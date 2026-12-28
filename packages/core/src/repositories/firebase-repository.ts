import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Firestore
} from "firebase/firestore";
import {
  deleteObject,
  getBlob,
  getDownloadURL,
  ref,
  uploadBytes,
  type FirebaseStorage
} from "firebase/storage";
import type {
  Appointment,
  AssignableFamilyRole,
  AuditLog,
  Exam,
  ExamResult,
  Family,
  FamilyHistoryItem,
  FamilyInvite,
  HealthDocument,
  HealthProfile,
  Lab,
  Medication,
  Professional,
  ProfileExportBundle,
  SurgeryHospitalization,
  Vaccine
} from "../schemas/index.js";
import {
  buildProfileExportBundle,
  deduplicateFamilyHistoryCopy,
  generateId,
  generateInviteCode
} from "../utils/index.js";
import type {
  AppointmentInput,
  AuditActorContext,
  CreateFamilyInput,
  ExamInput,
  ExamResultInput,
  FamilyHistoryInput,
  HealthDataRepository,
  HealthProfileInput,
  LabInput,
  MedicationInput,
  MoveProfileResult,
  ProfessionalInput,
  SurgeryHospitalizationInput,
  UploadDocumentInput,
  VaccineInput
} from "./types.js";

/**
 * Remove recursivamente chaves com valor `undefined` antes de gravar no Firestore,
 * pois o SDK do Cloud Firestore rejeita `undefined` em qualquer nível de objeto.
 */
export function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

export class FirebaseHealthRepository implements HealthDataRepository {
  constructor(
    private readonly db: Firestore,
    private readonly storage: FirebaseStorage
  ) {}

  private subCol(familyId: string, name: string) {
    return collection(this.db, "families", familyId, name);
  }

  private async writeAudit(
    familyId: string,
    userId: string,
    action: AuditLog["action"],
    entity: string,
    entityId: string,
    summary?: string,
    actor?: AuditActorContext
  ): Promise<void> {
    let actorName = actor?.displayName;
    let actorEmail = actor?.email;
    if (!actorName) {
      try {
        const famSnap = await getDoc(doc(this.db, "families", familyId));
        if (famSnap.exists()) {
          const fam = famSnap.data() as Family;
          actorName = fam.members[userId]?.displayName;
          actorEmail = actorEmail || fam.members[userId]?.email;
        }
      } catch {
        // Fallback to userId only
      }
    }
    const id = generateId("audit");
    const log: AuditLog = {
      id,
      userId,
      actorName,
      actorEmail,
      action,
      entity,
      entityId,
      summary,
      createdAt: new Date().toISOString()
    };
    await setDoc(doc(this.subCol(familyId, "auditLogs"), id), stripUndefined(log));
  }

  async listUserFamilies(uid: string): Promise<Family[]> {
    const q = query(collection(this.db, "families"), where("memberIds", "array-contains", uid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Family);
  }

  async getDefaultFamilyId(uid: string): Promise<string | null> {
    try {
      const snap = await getDoc(doc(this.db, "users", uid));
      if (!snap.exists()) return null;
      const data = snap.data() as { defaultFamilyId?: string | null };
      return typeof data.defaultFamilyId === "string" && data.defaultFamilyId
        ? data.defaultFamilyId
        : null;
    } catch {
      return null;
    }
  }

  async setDefaultFamilyId(uid: string, familyId: string): Promise<void> {
    await setDoc(
      doc(this.db, "users", uid),
      {
        uid,
        defaultFamilyId: familyId,
        updatedAt: new Date().toISOString()
      },
      { merge: true }
    );
  }

  async createFamily(input: CreateFamilyInput): Promise<Family> {
    const now = new Date().toISOString();
    const id = generateId("fam");
    const family: Family = {
      id,
      name: input.name.trim(),
      createdBy: input.createdBy,
      memberIds: [input.createdBy],
      members: {
        [input.createdBy]: {
          role: "admin",
          displayName: input.displayName,
          email: input.email,
          joinedAt: now
        }
      },
      createdAt: now,
      updatedAt: now
    };
    await setDoc(doc(this.db, "families", id), stripUndefined(family));
    await this.writeAudit(id, input.createdBy, "create", "family", id);
    return family;
  }

  async listInvites(familyId: string): Promise<FamilyInvite[]> {
    const snap = await getDocs(this.subCol(familyId, "invites"));
    return snap.docs
      .map((d) => d.data() as FamilyInvite)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async createInvite(
    familyId: string,
    familyName: string,
    role: AssignableFamilyRole,
    createdBy: string
  ): Promise<FamilyInvite> {
    const now = new Date();
    const invite: FamilyInvite = {
      code: generateInviteCode(),
      familyId,
      familyName,
      role,
      createdBy,
      expiresAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      usedBy: null,
      usedAt: null,
      revoked: false,
      createdAt: now.toISOString()
    };
    await setDoc(doc(this.subCol(familyId, "invites"), invite.code), stripUndefined(invite));
    await this.writeAudit(familyId, createdBy, "create", "invite", invite.code);
    return invite;
  }

  async revokeInvite(familyId: string, code: string): Promise<void> {
    await updateDoc(doc(this.subCol(familyId, "invites"), code), { revoked: true });
  }

  async updateMemberRole(
    familyId: string,
    targetUid: string,
    role: AssignableFamilyRole
  ): Promise<void> {
    const famRef = doc(this.db, "families", familyId);
    const snap = await getDoc(famRef);
    if (!snap.exists()) return;
    const family = snap.data() as Family;
    if (family.members[targetUid]?.role === "admin" && role !== "admin") {
      const adminCount = Object.values(family.members).filter((m) => m.role === "admin").length;
      if (adminCount <= 1) {
        throw new Error("Não é possível rebaixar o único administrador do núcleo familiar.");
      }
    }
    await updateDoc(famRef, {
      [`members.${targetUid}.role`]: role,
      updatedAt: new Date().toISOString()
    });
  }

  async removeMember(familyId: string, targetUid: string): Promise<void> {
    const famRef = doc(this.db, "families", familyId);
    const snap = await getDoc(famRef);
    if (!snap.exists()) return;
    const family = snap.data() as Family;
    if (family.members[targetUid]?.role === "admin") {
      const adminCount = Object.values(family.members).filter((m) => m.role === "admin").length;
      if (adminCount <= 1) {
        throw new Error("Não é possível remover o único administrador do núcleo familiar.");
      }
    }
    const nextMembers = { ...family.members };
    delete nextMembers[targetUid];
    await updateDoc(famRef, {
      members: nextMembers,
      memberIds: family.memberIds.filter((id) => id !== targetUid),
      updatedAt: new Date().toISOString()
    });
  }

  async listProfiles(familyId: string): Promise<HealthProfile[]> {
    const snap = await getDocs(this.subCol(familyId, "profiles"));
    return snap.docs.map((d) => d.data() as HealthProfile);
  }

  async saveProfile(
    familyId: string,
    profile: HealthProfileInput,
    actorUid: string
  ): Promise<HealthProfile> {
    const now = new Date().toISOString();
    const id = profile.id || generateId("prof");
    const refDoc = doc(this.subCol(familyId, "profiles"), id);
    const existingSnap = profile.id ? await getDoc(refDoc) : null;
    const existing = existingSnap?.exists() ? (existingSnap.data() as HealthProfile) : null;

    const record: HealthProfile = {
      ...profile,
      id,
      familyId,
      perinatalHistory:
        profile.perinatalHistory !== undefined
          ? profile.perinatalHistory
          : (existing?.perinatalHistory ?? null),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now
    };
    await setDoc(refDoc, stripUndefined(record));
    await this.writeAudit(
      familyId,
      actorUid,
      existing ? "update" : "create",
      "profile",
      id,
      `${existing ? "Atualizou" : "Cadastrou"} perfil ${record.name}`
    );
    return record;
  }

  async moveProfileToFamily(
    sourceFamilyId: string,
    targetFamilyId: string,
    profileId: string,
    actorUid: string,
    actor?: AuditActorContext
  ): Promise<MoveProfileResult> {
    if (sourceFamilyId === targetFamilyId) {
      throw new Error("Selecione um núcleo de destino diferente do núcleo atual.");
    }
    const [sourceSnap, targetSnap] = await Promise.all([
      getDoc(doc(this.db, "families", sourceFamilyId)),
      getDoc(doc(this.db, "families", targetFamilyId))
    ]);
    if (!sourceSnap.exists() || !targetSnap.exists()) {
      throw new Error("Núcleo familiar de origem ou destino não encontrado.");
    }
    const sourceFamily = sourceSnap.data() as Family;
    const targetFamily = targetSnap.data() as Family;
    if (
      sourceFamily.members[actorUid]?.role !== "admin" ||
      targetFamily.members[actorUid]?.role !== "admin"
    ) {
      throw new Error("Apenas administradores de ambos os núcleos podem mover um perfil.");
    }

    const profRef = doc(this.subCol(sourceFamilyId, "profiles"), profileId);
    const profSnap = await getDoc(profRef);
    if (!profSnap.exists()) {
      throw new Error("Perfil não encontrado no núcleo de origem.");
    }
    const profile = profSnap.data() as HealthProfile;
    const now = new Date().toISOString();
    const movedProfile: HealthProfile = { ...profile, familyId: targetFamilyId, updatedAt: now };

    const movedCounts = {
      exams: 0,
      examResults: 0,
      medications: 0,
      vaccines: 0,
      appointments: 0,
      surgeriesHospitalizations: 0,
      familyHistory: 0,
      documents: 0
    };

    const clinicalSubs = [
      "exams",
      "examResults",
      "medications",
      "vaccines",
      "appointments",
      "surgeriesHospitalizations",
      "familyHistory"
    ] as const;

    const batch = writeBatch(this.db);
    batch.set(doc(this.subCol(targetFamilyId, "profiles"), profileId), stripUndefined(movedProfile));
    batch.delete(profRef);

    for (const sub of clinicalSubs) {
      const snap = await getDocs(
        query(this.subCol(sourceFamilyId, sub), where("profileId", "==", profileId))
      );
      movedCounts[sub] = snap.docs.length;
      for (const d of snap.docs) {
        batch.set(doc(this.subCol(targetFamilyId, sub), d.id), stripUndefined(d.data()));
        batch.delete(d.ref);
      }
    }

    // Migrar documentos (Storage + Firestore) para preservar isolamento em storage.rules
    const docsSnap = await getDocs(
      query(this.subCol(sourceFamilyId, "documents"), where("profileId", "==", profileId))
    );
    movedCounts.documents = docsSnap.docs.length;
    for (const d of docsSnap.docs) {
      const item = d.data() as HealthDocument;
      let nextStoragePath = item.storagePath;
      let nextDownloadUrl = item.downloadUrl;
      try {
        const oldRef = ref(this.storage, item.storagePath);
        const blob = await getBlob(oldRef);
        const safeFileName = item.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
        nextStoragePath = `families/${targetFamilyId}/documents/${item.id}/${safeFileName}`;
        const newRef = ref(this.storage, nextStoragePath);
        await uploadBytes(newRef, blob, { contentType: item.mimeType });
        nextDownloadUrl = await getDownloadURL(newRef);
        await deleteObject(oldRef).catch(() => undefined);
      } catch {
        // Mantém referência se o objeto não existir no Storage local/emulador
      }
      const migratedDoc: HealthDocument = {
        ...item,
        storagePath: nextStoragePath,
        downloadUrl: nextDownloadUrl
      };
      batch.set(doc(this.subCol(targetFamilyId, "documents"), d.id), stripUndefined(migratedDoc));
      batch.delete(d.ref);
    }

    await batch.commit();
    await this.writeAudit(
      sourceFamilyId,
      actorUid,
      "move",
      "profile",
      profileId,
      `Moveu perfil ${profile.name} para o núcleo "${targetFamily.name}"`,
      actor
    );
    await this.writeAudit(
      targetFamilyId,
      actorUid,
      "move",
      "profile",
      profileId,
      `Recebeu perfil ${profile.name} vindo do núcleo "${sourceFamily.name}"`,
      actor
    );
    return { profile: movedProfile, movedCounts };
  }

  async deleteProfileCascade(familyId: string, profileId: string, actorUid: string): Promise<void> {
    const docs = await this.listDocuments(familyId, profileId);
    for (const item of docs) {
      try {
        await deleteObject(ref(this.storage, item.storagePath));
      } catch {
        // Ignore already-deleted storage object
      }
    }

    const subcollections = [
      "documents",
      "examResults",
      "exams",
      "medications",
      "vaccines",
      "appointments",
      "surgeriesHospitalizations",
      "familyHistory"
    ];

    const batch = writeBatch(this.db);
    for (const sub of subcollections) {
      const snap = await getDocs(
        query(this.subCol(familyId, sub), where("profileId", "==", profileId))
      );
      snap.docs.forEach((d) => batch.delete(d.ref));
    }
    batch.delete(doc(this.subCol(familyId, "profiles"), profileId));
    await batch.commit();
    await this.writeAudit(familyId, actorUid, "delete", "profile", profileId);
  }

  async listProfessionals(familyId: string): Promise<Professional[]> {
    const snap = await getDocs(this.subCol(familyId, "professionals"));
    return snap.docs.map((d) => d.data() as Professional);
  }

  async saveProfessional(
    familyId: string,
    input: ProfessionalInput,
    actorUid: string
  ): Promise<Professional> {
    const now = new Date().toISOString();
    const id = input.id || generateId("spec");
    const isUpdate = Boolean(input.id);
    const record: Professional = {
      ...input,
      id,
      createdAt: now,
      updatedAt: now
    };
    await setDoc(doc(this.subCol(familyId, "professionals"), id), stripUndefined(record), { merge: true });
    await this.writeAudit(familyId, actorUid, isUpdate ? "update" : "create", "professional", id);
    return record;
  }

  async deleteProfessional(familyId: string, id: string, actorUid: string): Promise<void> {
    await deleteDoc(doc(this.subCol(familyId, "professionals"), id));
    await this.writeAudit(familyId, actorUid, "delete", "professional", id);
  }

  async listLabs(familyId: string): Promise<Lab[]> {
    const byName = new Map<string, Lab>();
    try {
      const globalSnap = await getDocs(collection(this.db, "globalLabs"));
      for (const d of globalSnap.docs) {
        const lab = { ...(d.data() as Lab), scope: "global" as const };
        byName.set(lab.name.trim().toLowerCase(), lab);
      }
    } catch {
      // Fallback silencioso caso regras de globalLabs ainda não tenham sido publicadas
    }
    try {
      const legacySnap = await getDocs(this.subCol(familyId, "labs"));
      for (const d of legacySnap.docs) {
        const lab = { ...(d.data() as Lab), scope: "family" as const };
        const key = lab.name.trim().toLowerCase();
        if (!byName.has(key)) {
          byName.set(key, lab);
        }
      }
    } catch {
      // Ignore if legacy subcollection is inaccessible
    }
    return Array.from(byName.values()).sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  }

  async saveLab(familyId: string, input: LabInput, actorUid: string): Promise<Lab> {
    const now = new Date().toISOString();
    const id = input.id || generateId("lab");
    const isUpdate = Boolean(input.id);
    const record: Lab = {
      ...input,
      id,
      scope: "global",
      createdBy: input.createdBy ?? actorUid,
      createdAt: now,
      updatedAt: now
    };
    try {
      await setDoc(doc(this.db, "globalLabs", id), stripUndefined(record), { merge: true });
    } catch {
      // Fallback para subcoleção do núcleo caso regras de globalLabs ainda não estejam publicadas
      await setDoc(doc(this.subCol(familyId, "labs"), id), stripUndefined({ ...record, scope: "family" }), {
        merge: true
      });
    }
    await this.writeAudit(
      familyId,
      actorUid,
      isUpdate ? "update" : "create",
      "lab",
      id,
      `${isUpdate ? "Atualizou" : "Cadastrou"} laboratório ${record.name}`
    );
    return record;
  }

  async deleteLab(familyId: string, id: string, actorUid: string): Promise<void> {
    await deleteDoc(doc(this.db, "globalLabs", id)).catch(() => undefined);
    await deleteDoc(doc(this.subCol(familyId, "labs"), id)).catch(() => undefined);
    await this.writeAudit(familyId, actorUid, "delete", "lab", id, "Removeu laboratório");
  }

  async listExams(familyId: string, profileId: string): Promise<Exam[]> {
    const snap = await getDocs(
      query(this.subCol(familyId, "exams"), where("profileId", "==", profileId))
    );
    return snap.docs
      .map((d) => d.data() as Exam)
      .sort((a, b) => b.examDate.localeCompare(a.examDate));
  }

  async saveExamWithResults(
    familyId: string,
    examInput: ExamInput,
    resultsInput: ExamResultInput[],
    actorUid: string
  ): Promise<{ exam: Exam; results: ExamResult[] }> {
    const now = new Date().toISOString();
    const examId = examInput.id || generateId("exam");
    const isUpdate = Boolean(examInput.id);
    const exam: Exam = { ...examInput, id: examId, createdAt: now, updatedAt: now };

    const batch = writeBatch(this.db);
    batch.set(doc(this.subCol(familyId, "exams"), examId), stripUndefined(exam), { merge: true });

    if (isUpdate) {
      const oldResults = await getDocs(
        query(this.subCol(familyId, "examResults"), where("examId", "==", examId))
      );
      oldResults.docs.forEach((d) => batch.delete(d.ref));
    }

    const results: ExamResult[] = resultsInput.map((r) => {
      const res: ExamResult = {
        ...r,
        id: r.id || generateId("res"),
        examId,
        createdAt: now
      };
      batch.set(doc(this.subCol(familyId, "examResults"), res.id), stripUndefined(res));
      return res;
    });

    await batch.commit();
    await this.writeAudit(familyId, actorUid, isUpdate ? "update" : "create", "exam", examId);
    return { exam, results };
  }

  async listExamResults(familyId: string, profileId: string): Promise<ExamResult[]> {
    const snap = await getDocs(
      query(this.subCol(familyId, "examResults"), where("profileId", "==", profileId))
    );
    return snap.docs
      .map((d) => d.data() as ExamResult)
      .sort((a, b) => a.measuredAt.localeCompare(b.measuredAt));
  }

  async deleteExam(familyId: string, examId: string, actorUid: string): Promise<void> {
    const batch = writeBatch(this.db);
    batch.delete(doc(this.subCol(familyId, "exams"), examId));
    const results = await getDocs(
      query(this.subCol(familyId, "examResults"), where("examId", "==", examId))
    );
    results.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
    await this.writeAudit(familyId, actorUid, "delete", "exam", examId);
  }

  async listMedications(familyId: string, profileId: string): Promise<Medication[]> {
    const snap = await getDocs(
      query(this.subCol(familyId, "medications"), where("profileId", "==", profileId))
    );
    return snap.docs
      .map((d) => d.data() as Medication)
      .sort((a, b) => b.startDate.localeCompare(a.startDate));
  }

  async saveMedication(
    familyId: string,
    input: MedicationInput,
    actorUid: string
  ): Promise<Medication> {
    const now = new Date().toISOString();
    const id = input.id || generateId("med");
    const isUpdate = Boolean(input.id);
    const record: Medication = { ...input, id, createdAt: now, updatedAt: now };
    await setDoc(doc(this.subCol(familyId, "medications"), id), stripUndefined(record), { merge: true });
    await this.writeAudit(
      familyId,
      actorUid,
      isUpdate ? "update" : "create",
      "medication",
      id,
      `${isUpdate ? "Atualizou" : "Cadastrou"} medicação ${record.name}`
    );
    return record;
  }

  async recordMedicationDose(
    familyId: string,
    medicationId: string,
    actorUid: string,
    recordedBy: string,
    notes?: string
  ): Promise<Medication> {
    const medRef = doc(this.subCol(familyId, "medications"), medicationId);
    const snap = await getDoc(medRef);
    if (!snap.exists()) {
      throw new Error("Medicação não encontrada.");
    }
    const existing = snap.data() as Medication;
    const now = new Date().toISOString();
    const updated: Medication = {
      ...existing,
      lastDoseTakenAt: now,
      lastDoseRecordedBy: recordedBy.trim() || "Responsável",
      lastDoseNotes: notes?.trim() || undefined,
      updatedAt: now
    };
    await setDoc(medRef, stripUndefined(updated), { merge: true });
    await this.writeAudit(
      familyId,
      actorUid,
      "update",
      "medication",
      medicationId,
      `Registrou dose aplicada de ${existing.name}`,
      { uid: actorUid, displayName: recordedBy }
    );
    return updated;
  }

  async deleteMedication(familyId: string, id: string, actorUid: string): Promise<void> {
    await deleteDoc(doc(this.subCol(familyId, "medications"), id));
    await this.writeAudit(familyId, actorUid, "delete", "medication", id);
  }

  async listVaccines(familyId: string, profileId: string): Promise<Vaccine[]> {
    const snap = await getDocs(
      query(this.subCol(familyId, "vaccines"), where("profileId", "==", profileId))
    );
    return snap.docs.map((d) => d.data() as Vaccine);
  }

  async saveVaccine(familyId: string, input: VaccineInput, actorUid: string): Promise<Vaccine> {
    const now = new Date().toISOString();
    const id = input.id || generateId("vac");
    const isUpdate = Boolean(input.id);
    const record: Vaccine = { ...input, id, createdAt: now, updatedAt: now };
    await setDoc(doc(this.subCol(familyId, "vaccines"), id), stripUndefined(record), { merge: true });
    await this.writeAudit(familyId, actorUid, isUpdate ? "update" : "create", "vaccine", id);
    return record;
  }

  async deleteVaccine(familyId: string, id: string, actorUid: string): Promise<void> {
    await deleteDoc(doc(this.subCol(familyId, "vaccines"), id));
    await this.writeAudit(familyId, actorUid, "delete", "vaccine", id);
  }

  async listAppointments(familyId: string, profileId: string): Promise<Appointment[]> {
    const snap = await getDocs(
      query(this.subCol(familyId, "appointments"), where("profileId", "==", profileId))
    );
    return snap.docs
      .map((d) => d.data() as Appointment)
      .sort((a, b) => b.startsAt.localeCompare(a.startsAt));
  }

  async saveAppointment(
    familyId: string,
    input: AppointmentInput,
    actorUid: string
  ): Promise<Appointment> {
    const now = new Date().toISOString();
    const id = input.id || generateId("appt");
    const isUpdate = Boolean(input.id);
    const record: Appointment = { ...input, id, createdAt: now, updatedAt: now };
    await setDoc(doc(this.subCol(familyId, "appointments"), id), stripUndefined(record), { merge: true });
    await this.writeAudit(familyId, actorUid, isUpdate ? "update" : "create", "appointment", id);
    return record;
  }

  async deleteAppointment(familyId: string, id: string, actorUid: string): Promise<void> {
    await deleteDoc(doc(this.subCol(familyId, "appointments"), id));
    await this.writeAudit(familyId, actorUid, "delete", "appointment", id);
  }

  async listSurgeriesHospitalizations(
    familyId: string,
    profileId: string
  ): Promise<SurgeryHospitalization[]> {
    const snap = await getDocs(
      query(this.subCol(familyId, "surgeriesHospitalizations"), where("profileId", "==", profileId))
    );
    return snap.docs
      .map((d) => d.data() as SurgeryHospitalization)
      .sort((a, b) => b.startDate.localeCompare(a.startDate));
  }

  async saveSurgeryHospitalization(
    familyId: string,
    input: SurgeryHospitalizationInput,
    actorUid: string
  ): Promise<SurgeryHospitalization> {
    const now = new Date().toISOString();
    const id = input.id || generateId("sh");
    const isUpdate = Boolean(input.id);
    const record: SurgeryHospitalization = { ...input, id, createdAt: now, updatedAt: now };
    await setDoc(doc(this.subCol(familyId, "surgeriesHospitalizations"), id), stripUndefined(record), {
      merge: true
    });
    await this.writeAudit(
      familyId,
      actorUid,
      isUpdate ? "update" : "create",
      "surgeryHospitalization",
      id
    );
    return record;
  }

  async deleteSurgeryHospitalization(familyId: string, id: string, actorUid: string): Promise<void> {
    await deleteDoc(doc(this.subCol(familyId, "surgeriesHospitalizations"), id));
    await this.writeAudit(familyId, actorUid, "delete", "surgeryHospitalization", id);
  }

  async listFamilyHistory(familyId: string, profileId: string): Promise<FamilyHistoryItem[]> {
    const snap = await getDocs(
      query(this.subCol(familyId, "familyHistory"), where("profileId", "==", profileId))
    );
    return snap.docs.map((d) => d.data() as FamilyHistoryItem);
  }

  async saveFamilyHistory(
    familyId: string,
    input: FamilyHistoryInput,
    actorUid: string
  ): Promise<FamilyHistoryItem> {
    const now = new Date().toISOString();
    const id = input.id || generateId("fh");
    const isUpdate = Boolean(input.id);
    const record: FamilyHistoryItem = { ...input, id, createdAt: now, updatedAt: now };
    await setDoc(doc(this.subCol(familyId, "familyHistory"), id), stripUndefined(record), { merge: true });
    await this.writeAudit(familyId, actorUid, isUpdate ? "update" : "create", "familyHistory", id);
    return record;
  }

  async copyFamilyHistory(
    familyId: string,
    sourceProfileId: string,
    targetProfileId: string,
    actorUid: string
  ): Promise<FamilyHistoryItem[]> {
    const sourceItems = await this.listFamilyHistory(familyId, sourceProfileId);
    const existingTarget = await this.listFamilyHistory(familyId, targetProfileId);
    const created = deduplicateFamilyHistoryCopy(sourceItems, existingTarget, targetProfileId);
    if (created.length === 0) return [];
    const batch = writeBatch(this.db);
    for (const item of created) {
      batch.set(doc(this.subCol(familyId, "familyHistory"), item.id), stripUndefined(item));
    }
    await batch.commit();
    await this.writeAudit(familyId, actorUid, "create", "familyHistoryCopy", targetProfileId);
    return created;
  }

  async deleteFamilyHistory(familyId: string, id: string, actorUid: string): Promise<void> {
    await deleteDoc(doc(this.subCol(familyId, "familyHistory"), id));
    await this.writeAudit(familyId, actorUid, "delete", "familyHistory", id);
  }

  async listDocuments(familyId: string, profileId: string): Promise<HealthDocument[]> {
    const snap = await getDocs(
      query(this.subCol(familyId, "documents"), where("profileId", "==", profileId))
    );
    return snap.docs
      .map((d) => d.data() as HealthDocument)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async uploadDocument(familyId: string, input: UploadDocumentInput): Promise<HealthDocument> {
    const id = generateId("doc");
    const safeFileName = input.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `families/${familyId}/documents/${id}/${safeFileName}`;
    const storageRef = ref(this.storage, storagePath);
    await uploadBytes(storageRef, input.file, { contentType: input.mimeType });
    const downloadUrl = await getDownloadURL(storageRef);

    const record: HealthDocument = {
      id,
      profileId: input.profileId,
      relatedCollection: input.relatedCollection,
      relatedId: input.relatedId,
      fileName: input.fileName,
      mimeType: input.mimeType,
      storagePath,
      downloadUrl,
      sizeBytes: input.sizeBytes,
      uploadedBy: input.uploadedBy,
      createdAt: new Date().toISOString()
    };
    await setDoc(doc(this.subCol(familyId, "documents"), id), stripUndefined(record));
    await this.writeAudit(familyId, input.uploadedBy, "create", "document", id);
    return record;
  }

  async deleteDocument(familyId: string, documentId: string, actorUid: string): Promise<void> {
    const docRef = doc(this.subCol(familyId, "documents"), documentId);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const data = snap.data() as HealthDocument;
      try {
        await deleteObject(ref(this.storage, data.storagePath));
      } catch {
        // Ignore missing storage object
      }
    }
    await deleteDoc(docRef);
    await this.writeAudit(familyId, actorUid, "delete", "document", documentId);
  }

  async exportProfileBundle(
    familyId: string,
    profileId: string,
    actorUid: string
  ): Promise<ProfileExportBundle> {
    const famSnap = await getDoc(doc(this.db, "families", familyId));
    const profSnap = await getDoc(doc(this.subCol(familyId, "profiles"), profileId));
    if (!famSnap.exists() || !profSnap.exists()) {
      throw new Error("Perfil ou núcleo familiar não encontrado.");
    }
    const bundle = buildProfileExportBundle({
      family: famSnap.data() as Family,
      profile: profSnap.data() as HealthProfile,
      medications: await this.listMedications(familyId, profileId),
      vaccines: await this.listVaccines(familyId, profileId),
      exams: await this.listExams(familyId, profileId),
      examResults: await this.listExamResults(familyId, profileId),
      appointments: await this.listAppointments(familyId, profileId),
      surgeriesHospitalizations: await this.listSurgeriesHospitalizations(familyId, profileId),
      familyHistory: await this.listFamilyHistory(familyId, profileId),
      professionals: await this.listProfessionals(familyId),
      labs: await this.listLabs(familyId),
      documents: await this.listDocuments(familyId, profileId)
    });
    await this.writeAudit(familyId, actorUid, "export", "profile", profileId);
    return bundle;
  }

  async listAuditLogs(familyId: string): Promise<AuditLog[]> {
    const snap = await getDocs(this.subCol(familyId, "auditLogs"));
    return snap.docs
      .map((d) => d.data() as AuditLog)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
}
