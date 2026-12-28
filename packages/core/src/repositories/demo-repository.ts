import { createDemoSeedState, type DemoStoreState } from "../demo/seed.js";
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

const STORAGE_KEY = "saude_familiar_v2_demo_store";

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export class DemoHealthRepository implements HealthDataRepository {
  private state: DemoStoreState;
  private defaultFamilyByUser: Record<string, string> = {};
  private onStateChange?: (state: DemoStoreState) => void;

  constructor(
    initialState?: DemoStoreState,
    options?: { onStateChange?: (state: DemoStoreState) => void }
  ) {
    this.onStateChange = options?.onStateChange;
    this.state = initialState ? deepClone(initialState) : this.loadFromStorage();
  }

  public getStateSnapshot(): DemoStoreState {
    return deepClone(this.state);
  }

  public hydrateState(nextState: DemoStoreState): void {
    this.state = deepClone(nextState);
  }

  private getBrowserStorage():
    | { getItem(key: string): string | null; setItem(key: string, value: string): void }
    | undefined {
    const g = globalThis as unknown as {
      localStorage?: {
        getItem(key: string): string | null;
        setItem(key: string, value: string): void;
      };
    };
    return g.localStorage;
  }

  private loadFromStorage(): DemoStoreState {
    const storage = this.getBrowserStorage();
    if (storage) {
      try {
        const raw = storage.getItem(STORAGE_KEY);
        if (raw) {
          return JSON.parse(raw) as DemoStoreState;
        }
      } catch {
        // Fallback to clean seed
      }
    }
    return createDemoSeedState();
  }

  private persist(): void {
    if (this.onStateChange) {
      try {
        this.onStateChange(this.getStateSnapshot());
      } catch {
        // Ignore custom persistence errors
      }
    }
    const storage = this.getBrowserStorage();
    if (storage) {
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify(this.state));
      } catch {
        // Ignore storage quota errors in demo mode
      }
    }
  }

  public reset(): void {
    this.state = createDemoSeedState();
    this.persist();
  }

  private pushAudit(
    familyId: string,
    userId: string,
    action: AuditLog["action"],
    entity: string,
    entityId: string,
    summary?: string,
    actor?: AuditActorContext
  ): void {
    if (!this.state.auditLogs[familyId]) this.state.auditLogs[familyId] = [];
    const family = this.state.families.find((f) => f.id === familyId);
    const member = family?.members[userId];
    this.state.auditLogs[familyId].unshift({
      id: generateId("audit"),
      userId,
      actorName: actor?.displayName || member?.displayName,
      actorEmail: actor?.email || member?.email,
      action,
      entity,
      entityId,
      summary,
      createdAt: new Date().toISOString()
    });
  }

  async listUserFamilies(uid: string): Promise<Family[]> {
    return this.state.families.filter((f) => f.memberIds.includes(uid));
  }

  async getDefaultFamilyId(uid: string): Promise<string | null> {
    return this.defaultFamilyByUser[uid] ?? null;
  }

  async setDefaultFamilyId(uid: string, familyId: string): Promise<void> {
    this.defaultFamilyByUser[uid] = familyId;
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
    this.state.families.push(family);
    this.state.profiles[id] = [];
    this.state.professionals[id] = [];
    this.state.labs[id] = [];
    this.state.exams[id] = [];
    this.state.examResults[id] = [];
    this.state.medications[id] = [];
    this.state.vaccines[id] = [];
    this.state.appointments[id] = [];
    this.state.surgeriesHospitalizations[id] = [];
    this.state.familyHistory[id] = [];
    this.state.documents[id] = [];
    this.state.invites[id] = [];
    this.pushAudit(id, input.createdBy, "create", "family", id);
    this.persist();
    return family;
  }

  async listInvites(familyId: string): Promise<FamilyInvite[]> {
    return [...(this.state.invites[familyId] ?? [])];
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
    if (!this.state.invites[familyId]) this.state.invites[familyId] = [];
    this.state.invites[familyId].unshift(invite);
    this.pushAudit(familyId, createdBy, "create", "invite", invite.code);
    this.persist();
    return invite;
  }

  async revokeInvite(familyId: string, code: string): Promise<void> {
    const list = this.state.invites[familyId] ?? [];
    const target = list.find((i) => i.code === code);
    if (target) {
      target.revoked = true;
      this.persist();
    }
  }

  async updateMemberRole(
    familyId: string,
    targetUid: string,
    role: AssignableFamilyRole
  ): Promise<void> {
    const family = this.state.families.find((f) => f.id === familyId);
    if (!family || !family.members[targetUid]) return;
    if (family.members[targetUid].role === "admin" && role !== "admin") {
      const adminCount = Object.values(family.members).filter((m) => m.role === "admin").length;
      if (adminCount <= 1) {
        throw new Error("Não é possível rebaixar o único administrador do núcleo familiar.");
      }
    }
    family.members[targetUid].role = role;
    family.updatedAt = new Date().toISOString();
    this.persist();
  }

  async removeMember(familyId: string, targetUid: string): Promise<void> {
    const family = this.state.families.find((f) => f.id === familyId);
    if (!family || !family.members[targetUid]) return;
    if (family.members[targetUid].role === "admin") {
      const adminCount = Object.values(family.members).filter((m) => m.role === "admin").length;
      if (adminCount <= 1) {
        throw new Error("Não é possível remover o único administrador do núcleo familiar.");
      }
    }
    delete family.members[targetUid];
    family.memberIds = family.memberIds.filter((id) => id !== targetUid);
    family.updatedAt = new Date().toISOString();
    this.persist();
  }

  async listProfiles(familyId: string): Promise<HealthProfile[]> {
    return [...(this.state.profiles[familyId] ?? [])];
  }

  async saveProfile(
    familyId: string,
    profile: HealthProfileInput,
    actorUid: string
  ): Promise<HealthProfile> {
    const now = new Date().toISOString();
    if (!this.state.profiles[familyId]) this.state.profiles[familyId] = [];
    const list = this.state.profiles[familyId];
    const existingIdx = profile.id ? list.findIndex((p) => p.id === profile.id) : -1;
    if (existingIdx >= 0) {
      const existing = list[existingIdx];
      const updated: HealthProfile = {
        ...existing,
        ...profile,
        id: existing.id,
        familyId,
        perinatalHistory:
          profile.perinatalHistory !== undefined
            ? profile.perinatalHistory
            : existing.perinatalHistory,
        updatedAt: now
      };
      list[existingIdx] = updated;
      this.pushAudit(familyId, actorUid, "update", "profile", updated.id);
      this.persist();
      return updated;
    }
    const created: HealthProfile = {
      ...profile,
      id: profile.id || generateId("prof"),
      familyId,
      createdAt: now,
      updatedAt: now
    };
    list.push(created);
    this.pushAudit(familyId, actorUid, "create", "profile", created.id);
    this.persist();
    return created;
  }

  async deleteProfileCascade(familyId: string, profileId: string, actorUid: string): Promise<void> {
    this.state.documents[familyId] = (this.state.documents[familyId] ?? []).filter(
      (d) => d.profileId !== profileId
    );
    this.state.examResults[familyId] = (this.state.examResults[familyId] ?? []).filter(
      (r) => r.profileId !== profileId
    );
    this.state.exams[familyId] = (this.state.exams[familyId] ?? []).filter(
      (e) => e.profileId !== profileId
    );
    this.state.medications[familyId] = (this.state.medications[familyId] ?? []).filter(
      (m) => m.profileId !== profileId
    );
    this.state.vaccines[familyId] = (this.state.vaccines[familyId] ?? []).filter(
      (v) => v.profileId !== profileId
    );
    this.state.appointments[familyId] = (this.state.appointments[familyId] ?? []).filter(
      (a) => a.profileId !== profileId
    );
    this.state.surgeriesHospitalizations[familyId] = (
      this.state.surgeriesHospitalizations[familyId] ?? []
    ).filter((s) => s.profileId !== profileId);
    this.state.familyHistory[familyId] = (this.state.familyHistory[familyId] ?? []).filter(
      (fh) => fh.profileId !== profileId
    );
    this.state.profiles[familyId] = (this.state.profiles[familyId] ?? []).filter(
      (p) => p.id !== profileId
    );
    this.pushAudit(familyId, actorUid, "delete", "profile", profileId, "Excluiu ficha de perfil e dados vinculados");
    this.persist();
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
    const sourceFamily = this.state.families.find((f) => f.id === sourceFamilyId);
    const targetFamily = this.state.families.find((f) => f.id === targetFamilyId);
    if (!sourceFamily || !targetFamily) {
      throw new Error("Núcleo familiar de origem ou destino não encontrado.");
    }
    if (
      sourceFamily.members[actorUid]?.role !== "admin" ||
      targetFamily.members[actorUid]?.role !== "admin"
    ) {
      throw new Error("Apenas administradores de ambos os núcleos podem mover um perfil.");
    }

    const sourceProfiles = this.state.profiles[sourceFamilyId] ?? [];
    const profile = sourceProfiles.find((p) => p.id === profileId);
    if (!profile) {
      throw new Error("Perfil não encontrado no núcleo de origem.");
    }

    const now = new Date().toISOString();
    const movedProfile: HealthProfile = { ...profile, familyId: targetFamilyId, updatedAt: now };

    this.state.profiles[sourceFamilyId] = sourceProfiles.filter((p) => p.id !== profileId);
    if (!this.state.profiles[targetFamilyId]) this.state.profiles[targetFamilyId] = [];
    this.state.profiles[targetFamilyId].push(movedProfile);

    const moveByProfile = <T extends { profileId: string }>(
      map: Record<string, T[]>
    ): number => {
      const src = map[sourceFamilyId] ?? [];
      const toMove = src.filter((item) => item.profileId === profileId);
      map[sourceFamilyId] = src.filter((item) => item.profileId !== profileId);
      if (!map[targetFamilyId]) map[targetFamilyId] = [];
      map[targetFamilyId].push(...toMove);
      return toMove.length;
    };

    const movedCounts = {
      exams: moveByProfile(this.state.exams),
      examResults: moveByProfile(this.state.examResults),
      medications: moveByProfile(this.state.medications),
      vaccines: moveByProfile(this.state.vaccines),
      appointments: moveByProfile(this.state.appointments),
      surgeriesHospitalizations: moveByProfile(this.state.surgeriesHospitalizations),
      familyHistory: moveByProfile(this.state.familyHistory),
      documents: moveByProfile(this.state.documents)
    };

    this.pushAudit(
      sourceFamilyId,
      actorUid,
      "move",
      "profile",
      profileId,
      `Moveu perfil ${profile.name} para o núcleo "${targetFamily.name}"`,
      actor
    );
    this.pushAudit(
      targetFamilyId,
      actorUid,
      "move",
      "profile",
      profileId,
      `Recebeu perfil ${profile.name} vindo do núcleo "${sourceFamily.name}"`,
      actor
    );
    this.persist();
    return { profile: movedProfile, movedCounts };
  }

  async listProfessionals(familyId: string): Promise<Professional[]> {
    return [...(this.state.professionals[familyId] ?? [])];
  }

  async saveProfessional(
    familyId: string,
    input: ProfessionalInput,
    actorUid: string
  ): Promise<Professional> {
    const now = new Date().toISOString();
    if (!this.state.professionals[familyId]) this.state.professionals[familyId] = [];
    const list = this.state.professionals[familyId];
    const idx = input.id ? list.findIndex((p) => p.id === input.id) : -1;
    if (idx >= 0) {
      const updated: Professional = { ...list[idx], ...input, id: list[idx].id, updatedAt: now };
      list[idx] = updated;
      this.pushAudit(familyId, actorUid, "update", "professional", updated.id);
      this.persist();
      return updated;
    }
    const created: Professional = {
      ...input,
      id: input.id || generateId("spec"),
      createdAt: now,
      updatedAt: now
    };
    list.push(created);
    this.pushAudit(familyId, actorUid, "create", "professional", created.id);
    this.persist();
    return created;
  }

  async deleteProfessional(familyId: string, id: string, actorUid: string): Promise<void> {
    this.state.professionals[familyId] = (this.state.professionals[familyId] ?? []).filter(
      (p) => p.id !== id
    );
    this.pushAudit(familyId, actorUid, "delete", "professional", id);
    this.persist();
  }

  async listLabs(_familyId: string): Promise<Lab[]> {
    const byKey = new Map<string, Lab>();
    for (const list of Object.values(this.state.labs)) {
      for (const lab of list) {
        const key = lab.name.trim().toLowerCase();
        if (!byKey.has(key)) {
          byKey.set(key, { ...lab, scope: lab.scope ?? "global" });
        }
      }
    }
    return Array.from(byKey.values()).sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  }

  async saveLab(familyId: string, input: LabInput, actorUid: string): Promise<Lab> {
    const now = new Date().toISOString();
    const globalKey = "__global__";
    if (!this.state.labs[globalKey]) this.state.labs[globalKey] = [];
    // Update existing in any bucket if editing by id
    if (input.id) {
      for (const list of Object.values(this.state.labs)) {
        const idx = list.findIndex((l) => l.id === input.id);
        if (idx >= 0) {
          const updated: Lab = {
            ...list[idx],
            ...input,
            id: list[idx].id,
            scope: "global",
            updatedAt: now
          };
          list[idx] = updated;
          this.pushAudit(familyId, actorUid, "update", "lab", updated.id, `Atualizou laboratório ${updated.name}`);
          this.persist();
          return updated;
        }
      }
    }
    const created: Lab = {
      ...input,
      id: input.id || generateId("lab"),
      scope: "global",
      createdBy: actorUid,
      createdAt: now,
      updatedAt: now
    };
    this.state.labs[globalKey].push(created);
    this.pushAudit(familyId, actorUid, "create", "lab", created.id, `Cadastrou laboratório ${created.name}`);
    this.persist();
    return created;
  }

  async deleteLab(familyId: string, id: string, actorUid: string): Promise<void> {
    for (const key of Object.keys(this.state.labs)) {
      this.state.labs[key] = (this.state.labs[key] ?? []).filter((l) => l.id !== id);
    }
    this.pushAudit(familyId, actorUid, "delete", "lab", id, "Removeu laboratório");
    this.persist();
  }

  async listExams(familyId: string, profileId: string): Promise<Exam[]> {
    return (this.state.exams[familyId] ?? [])
      .filter((e) => e.profileId === profileId)
      .sort((a, b) => b.examDate.localeCompare(a.examDate));
  }

  async saveExamWithResults(
    familyId: string,
    examInput: ExamInput,
    resultsInput: ExamResultInput[],
    actorUid: string
  ): Promise<{ exam: Exam; results: ExamResult[] }> {
    const now = new Date().toISOString();
    if (!this.state.exams[familyId]) this.state.exams[familyId] = [];
    if (!this.state.examResults[familyId]) this.state.examResults[familyId] = [];
    const list = this.state.exams[familyId];
    const idx = examInput.id ? list.findIndex((e) => e.id === examInput.id) : -1;
    let savedExam: Exam;
    if (idx >= 0) {
      savedExam = { ...list[idx], ...examInput, id: list[idx].id, updatedAt: now };
      list[idx] = savedExam;
      this.state.examResults[familyId] = this.state.examResults[familyId].filter(
        (r) => r.examId !== savedExam.id
      );
      this.pushAudit(familyId, actorUid, "update", "exam", savedExam.id);
    } else {
      savedExam = {
        ...examInput,
        id: examInput.id || generateId("exam"),
        createdAt: now,
        updatedAt: now
      };
      list.push(savedExam);
      this.pushAudit(familyId, actorUid, "create", "exam", savedExam.id);
    }

    const savedResults: ExamResult[] = resultsInput.map((r) => ({
      ...r,
      id: r.id || generateId("res"),
      examId: savedExam.id,
      createdAt: now
    }));
    this.state.examResults[familyId].push(...savedResults);
    this.persist();
    return { exam: savedExam, results: savedResults };
  }

  async listExamResults(familyId: string, profileId: string): Promise<ExamResult[]> {
    return (this.state.examResults[familyId] ?? [])
      .filter((r) => r.profileId === profileId)
      .sort((a, b) => a.measuredAt.localeCompare(b.measuredAt));
  }

  async deleteExam(familyId: string, examId: string, actorUid: string): Promise<void> {
    this.state.exams[familyId] = (this.state.exams[familyId] ?? []).filter((e) => e.id !== examId);
    this.state.examResults[familyId] = (this.state.examResults[familyId] ?? []).filter(
      (r) => r.examId !== examId
    );
    this.pushAudit(familyId, actorUid, "delete", "exam", examId);
    this.persist();
  }

  async listMedications(familyId: string, profileId: string): Promise<Medication[]> {
    return (this.state.medications[familyId] ?? [])
      .filter((m) => m.profileId === profileId)
      .sort((a, b) => b.startDate.localeCompare(a.startDate));
  }

  async saveMedication(
    familyId: string,
    input: MedicationInput,
    actorUid: string
  ): Promise<Medication> {
    const now = new Date().toISOString();
    if (!this.state.medications[familyId]) this.state.medications[familyId] = [];
    const list = this.state.medications[familyId];
    const idx = input.id ? list.findIndex((m) => m.id === input.id) : -1;
    if (idx >= 0) {
      const updated: Medication = { ...list[idx], ...input, id: list[idx].id, updatedAt: now };
      list[idx] = updated;
      this.pushAudit(familyId, actorUid, "update", "medication", updated.id);
      this.persist();
      return updated;
    }
    const created: Medication = {
      ...input,
      id: input.id || generateId("med"),
      createdAt: now,
      updatedAt: now
    };
    list.push(created);
    this.pushAudit(familyId, actorUid, "create", "medication", created.id, `Cadastrou medicação ${created.name}`);
    this.persist();
    return created;
  }

  async recordMedicationDose(
    familyId: string,
    medicationId: string,
    actorUid: string,
    recordedBy: string,
    notes?: string
  ): Promise<Medication> {
    const list = this.state.medications[familyId] ?? [];
    const idx = list.findIndex((m) => m.id === medicationId);
    if (idx < 0) {
      throw new Error("Medicação não encontrada.");
    }
    const now = new Date().toISOString();
    const updated: Medication = {
      ...list[idx],
      lastDoseTakenAt: now,
      lastDoseRecordedBy: recordedBy.trim() || "Responsável",
      lastDoseNotes: notes?.trim() || undefined,
      updatedAt: now
    };
    list[idx] = updated;
    this.pushAudit(
      familyId,
      actorUid,
      "update",
      "medication",
      updated.id,
      `Registrou dose aplicada de ${updated.name}`,
      { uid: actorUid, displayName: recordedBy }
    );
    this.persist();
    return updated;
  }

  async deleteMedication(familyId: string, id: string, actorUid: string): Promise<void> {
    this.state.medications[familyId] = (this.state.medications[familyId] ?? []).filter(
      (m) => m.id !== id
    );
    this.pushAudit(familyId, actorUid, "delete", "medication", id);
    this.persist();
  }

  async listVaccines(familyId: string, profileId: string): Promise<Vaccine[]> {
    return (this.state.vaccines[familyId] ?? []).filter((v) => v.profileId === profileId);
  }

  async saveVaccine(familyId: string, input: VaccineInput, actorUid: string): Promise<Vaccine> {
    const now = new Date().toISOString();
    if (!this.state.vaccines[familyId]) this.state.vaccines[familyId] = [];
    const list = this.state.vaccines[familyId];
    const idx = input.id ? list.findIndex((v) => v.id === input.id) : -1;
    if (idx >= 0) {
      const updated: Vaccine = { ...list[idx], ...input, id: list[idx].id, updatedAt: now };
      list[idx] = updated;
      this.pushAudit(familyId, actorUid, "update", "vaccine", updated.id);
      this.persist();
      return updated;
    }
    const created: Vaccine = {
      ...input,
      id: input.id || generateId("vac"),
      createdAt: now,
      updatedAt: now
    };
    list.push(created);
    this.pushAudit(familyId, actorUid, "create", "vaccine", created.id);
    this.persist();
    return created;
  }

  async deleteVaccine(familyId: string, id: string, actorUid: string): Promise<void> {
    this.state.vaccines[familyId] = (this.state.vaccines[familyId] ?? []).filter(
      (v) => v.id !== id
    );
    this.pushAudit(familyId, actorUid, "delete", "vaccine", id);
    this.persist();
  }

  async listAppointments(familyId: string, profileId: string): Promise<Appointment[]> {
    return (this.state.appointments[familyId] ?? [])
      .filter((a) => a.profileId === profileId)
      .sort((a, b) => b.startsAt.localeCompare(a.startsAt));
  }

  async saveAppointment(
    familyId: string,
    input: AppointmentInput,
    actorUid: string
  ): Promise<Appointment> {
    const now = new Date().toISOString();
    if (!this.state.appointments[familyId]) this.state.appointments[familyId] = [];
    const list = this.state.appointments[familyId];
    const idx = input.id ? list.findIndex((a) => a.id === input.id) : -1;
    if (idx >= 0) {
      const updated: Appointment = { ...list[idx], ...input, id: list[idx].id, updatedAt: now };
      list[idx] = updated;
      this.pushAudit(familyId, actorUid, "update", "appointment", updated.id);
      this.persist();
      return updated;
    }
    const created: Appointment = {
      ...input,
      id: input.id || generateId("appt"),
      createdAt: now,
      updatedAt: now
    };
    list.push(created);
    this.pushAudit(familyId, actorUid, "create", "appointment", created.id);
    this.persist();
    return created;
  }

  async deleteAppointment(familyId: string, id: string, actorUid: string): Promise<void> {
    this.state.appointments[familyId] = (this.state.appointments[familyId] ?? []).filter(
      (a) => a.id !== id
    );
    this.pushAudit(familyId, actorUid, "delete", "appointment", id);
    this.persist();
  }

  async listSurgeriesHospitalizations(
    familyId: string,
    profileId: string
  ): Promise<SurgeryHospitalization[]> {
    return (this.state.surgeriesHospitalizations[familyId] ?? [])
      .filter((s) => s.profileId === profileId)
      .sort((a, b) => b.startDate.localeCompare(a.startDate));
  }

  async saveSurgeryHospitalization(
    familyId: string,
    input: SurgeryHospitalizationInput,
    actorUid: string
  ): Promise<SurgeryHospitalization> {
    const now = new Date().toISOString();
    if (!this.state.surgeriesHospitalizations[familyId]) {
      this.state.surgeriesHospitalizations[familyId] = [];
    }
    const list = this.state.surgeriesHospitalizations[familyId];
    const idx = input.id ? list.findIndex((s) => s.id === input.id) : -1;
    if (idx >= 0) {
      const updated: SurgeryHospitalization = {
        ...list[idx],
        ...input,
        id: list[idx].id,
        updatedAt: now
      };
      list[idx] = updated;
      this.pushAudit(familyId, actorUid, "update", "surgeryHospitalization", updated.id);
      this.persist();
      return updated;
    }
    const created: SurgeryHospitalization = {
      ...input,
      id: input.id || generateId("sh"),
      createdAt: now,
      updatedAt: now
    };
    list.push(created);
    this.pushAudit(familyId, actorUid, "create", "surgeryHospitalization", created.id);
    this.persist();
    return created;
  }

  async deleteSurgeryHospitalization(familyId: string, id: string, actorUid: string): Promise<void> {
    this.state.surgeriesHospitalizations[familyId] = (
      this.state.surgeriesHospitalizations[familyId] ?? []
    ).filter((s) => s.id !== id);
    this.pushAudit(familyId, actorUid, "delete", "surgeryHospitalization", id);
    this.persist();
  }

  async listFamilyHistory(familyId: string, profileId: string): Promise<FamilyHistoryItem[]> {
    return (this.state.familyHistory[familyId] ?? []).filter((fh) => fh.profileId === profileId);
  }

  async saveFamilyHistory(
    familyId: string,
    input: FamilyHistoryInput,
    actorUid: string
  ): Promise<FamilyHistoryItem> {
    const now = new Date().toISOString();
    if (!this.state.familyHistory[familyId]) this.state.familyHistory[familyId] = [];
    const list = this.state.familyHistory[familyId];
    const idx = input.id ? list.findIndex((fh) => fh.id === input.id) : -1;
    if (idx >= 0) {
      const updated: FamilyHistoryItem = {
        ...list[idx],
        ...input,
        id: list[idx].id,
        updatedAt: now
      };
      list[idx] = updated;
      this.pushAudit(familyId, actorUid, "update", "familyHistory", updated.id);
      this.persist();
      return updated;
    }
    const created: FamilyHistoryItem = {
      ...input,
      id: input.id || generateId("fh"),
      createdAt: now,
      updatedAt: now
    };
    list.push(created);
    this.pushAudit(familyId, actorUid, "create", "familyHistory", created.id);
    this.persist();
    return created;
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
    if (!this.state.familyHistory[familyId]) this.state.familyHistory[familyId] = [];
    this.state.familyHistory[familyId].push(...created);
    if (created.length > 0) {
      this.pushAudit(familyId, actorUid, "create", "familyHistoryCopy", targetProfileId);
      this.persist();
    }
    return created;
  }

  async deleteFamilyHistory(familyId: string, id: string, actorUid: string): Promise<void> {
    this.state.familyHistory[familyId] = (this.state.familyHistory[familyId] ?? []).filter(
      (fh) => fh.id !== id
    );
    this.pushAudit(familyId, actorUid, "delete", "familyHistory", id);
    this.persist();
  }

  async listDocuments(familyId: string, profileId: string): Promise<HealthDocument[]> {
    return (this.state.documents[familyId] ?? []).filter((d) => d.profileId === profileId);
  }

  async uploadDocument(familyId: string, input: UploadDocumentInput): Promise<HealthDocument> {
    const id = generateId("doc");
    const downloadUrl =
      typeof URL !== "undefined" && typeof input.file !== "undefined"
        ? URL.createObjectURL(input.file)
        : undefined;
    const doc: HealthDocument = {
      id,
      profileId: input.profileId,
      relatedCollection: input.relatedCollection,
      relatedId: input.relatedId,
      fileName: input.fileName,
      mimeType: input.mimeType,
      storagePath: `families/${familyId}/documents/${id}/${input.fileName}`,
      downloadUrl,
      sizeBytes: input.sizeBytes,
      uploadedBy: input.uploadedBy,
      createdAt: new Date().toISOString()
    };
    if (!this.state.documents[familyId]) this.state.documents[familyId] = [];
    this.state.documents[familyId].unshift(doc);
    this.pushAudit(familyId, input.uploadedBy, "create", "document", id);
    this.persist();
    return doc;
  }

  async deleteDocument(familyId: string, documentId: string, actorUid: string): Promise<void> {
    this.state.documents[familyId] = (this.state.documents[familyId] ?? []).filter(
      (d) => d.id !== documentId
    );
    this.pushAudit(familyId, actorUid, "delete", "document", documentId);
    this.persist();
  }

  async exportProfileBundle(
    familyId: string,
    profileId: string,
    actorUid: string
  ): Promise<ProfileExportBundle> {
    const family = this.state.families.find((f) => f.id === familyId);
    const profile = (this.state.profiles[familyId] ?? []).find((p) => p.id === profileId);
    if (!family || !profile) {
      throw new Error("Perfil ou núcleo familiar não encontrado.");
    }
    const bundle = buildProfileExportBundle({
      family,
      profile,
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
    this.pushAudit(familyId, actorUid, "export", "profile", profileId);
    this.persist();
    return bundle;
  }

  async listAuditLogs(familyId: string): Promise<AuditLog[]> {
    return [...(this.state.auditLogs[familyId] ?? [])];
  }
}
