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
  RelatedDocumentCollection,
  SurgeryHospitalization,
  Vaccine
} from "../schemas/index.js";

export type CreateFamilyInput = {
  name: string;
  createdBy: string;
  displayName: string;
  email: string;
};

export type HealthProfileInput = Omit<HealthProfile, "id" | "familyId" | "createdAt" | "updatedAt"> & {
  id?: string;
};

export type ProfessionalInput = Omit<Professional, "id" | "createdAt" | "updatedAt"> & {
  id?: string;
};

export type LabInput = Omit<Lab, "id" | "createdAt" | "updatedAt"> & {
  id?: string;
};

export type ExamInput = Omit<Exam, "id" | "createdAt" | "updatedAt"> & {
  id?: string;
};

export type ExamResultInput = Omit<ExamResult, "id" | "examId" | "createdAt"> & {
  id?: string;
};

export type MedicationInput = Omit<Medication, "id" | "createdAt" | "updatedAt"> & {
  id?: string;
};

export type VaccineInput = Omit<Vaccine, "id" | "createdAt" | "updatedAt"> & {
  id?: string;
};

export type AppointmentInput = Omit<Appointment, "id" | "createdAt" | "updatedAt"> & {
  id?: string;
};

export type SurgeryHospitalizationInput = Omit<
  SurgeryHospitalization,
  "id" | "createdAt" | "updatedAt"
> & {
  id?: string;
};

export type FamilyHistoryInput = Omit<FamilyHistoryItem, "id" | "createdAt" | "updatedAt"> & {
  id?: string;
};

export interface AuditActorContext {
  uid: string;
  displayName?: string;
  email?: string;
}

export interface MoveProfileResult {
  profile: HealthProfile;
  movedCounts: {
    exams: number;
    examResults: number;
    medications: number;
    vaccines: number;
    appointments: number;
    surgeriesHospitalizations: number;
    familyHistory: number;
    documents: number;
  };
}

export interface UploadDocumentInput {
  profileId: string;
  relatedCollection: RelatedDocumentCollection;
  relatedId: string;
  file: Blob | File;
  fileName: string;
  mimeType: HealthDocument["mimeType"];
  sizeBytes: number;
  uploadedBy: string;
}

export interface HealthDataRepository {
  listUserFamilies(uid: string): Promise<Family[]>;
  getDefaultFamilyId(uid: string): Promise<string | null>;
  setDefaultFamilyId(uid: string, familyId: string): Promise<void>;
  createFamily(input: CreateFamilyInput): Promise<Family>;
  listInvites(familyId: string): Promise<FamilyInvite[]>;
  createInvite(
    familyId: string,
    familyName: string,
    role: AssignableFamilyRole,
    createdBy: string
  ): Promise<FamilyInvite>;
  revokeInvite(familyId: string, code: string): Promise<void>;
  updateMemberRole(familyId: string, targetUid: string, role: AssignableFamilyRole): Promise<void>;
  removeMember(familyId: string, targetUid: string): Promise<void>;

  listProfiles(familyId: string): Promise<HealthProfile[]>;
  saveProfile(familyId: string, profile: HealthProfileInput, actorUid: string): Promise<HealthProfile>;
  deleteProfileCascade(familyId: string, profileId: string, actorUid: string): Promise<void>;
  moveProfileToFamily(
    sourceFamilyId: string,
    targetFamilyId: string,
    profileId: string,
    actorUid: string,
    actor?: AuditActorContext
  ): Promise<MoveProfileResult>;

  listProfessionals(familyId: string): Promise<Professional[]>;
  saveProfessional(familyId: string, input: ProfessionalInput, actorUid: string): Promise<Professional>;
  deleteProfessional(familyId: string, id: string, actorUid: string): Promise<void>;

  listLabs(familyId: string): Promise<Lab[]>;
  saveLab(familyId: string, input: LabInput, actorUid: string): Promise<Lab>;
  deleteLab(familyId: string, id: string, actorUid: string): Promise<void>;

  listExams(familyId: string, profileId: string): Promise<Exam[]>;
  saveExamWithResults(
    familyId: string,
    exam: ExamInput,
    results: ExamResultInput[],
    actorUid: string
  ): Promise<{ exam: Exam; results: ExamResult[] }>;
  listExamResults(familyId: string, profileId: string): Promise<ExamResult[]>;
  deleteExam(familyId: string, examId: string, actorUid: string): Promise<void>;

  listMedications(familyId: string, profileId: string): Promise<Medication[]>;
  saveMedication(familyId: string, input: MedicationInput, actorUid: string): Promise<Medication>;
  recordMedicationDose(
    familyId: string,
    medicationId: string,
    actorUid: string,
    recordedBy: string,
    notes?: string
  ): Promise<Medication>;
  deleteMedication(familyId: string, id: string, actorUid: string): Promise<void>;

  listVaccines(familyId: string, profileId: string): Promise<Vaccine[]>;
  saveVaccine(familyId: string, input: VaccineInput, actorUid: string): Promise<Vaccine>;
  deleteVaccine(familyId: string, id: string, actorUid: string): Promise<void>;

  listAppointments(familyId: string, profileId: string): Promise<Appointment[]>;
  saveAppointment(familyId: string, input: AppointmentInput, actorUid: string): Promise<Appointment>;
  deleteAppointment(familyId: string, id: string, actorUid: string): Promise<void>;

  listSurgeriesHospitalizations(familyId: string, profileId: string): Promise<SurgeryHospitalization[]>;
  saveSurgeryHospitalization(
    familyId: string,
    input: SurgeryHospitalizationInput,
    actorUid: string
  ): Promise<SurgeryHospitalization>;
  deleteSurgeryHospitalization(familyId: string, id: string, actorUid: string): Promise<void>;

  listFamilyHistory(familyId: string, profileId: string): Promise<FamilyHistoryItem[]>;
  saveFamilyHistory(familyId: string, input: FamilyHistoryInput, actorUid: string): Promise<FamilyHistoryItem>;
  copyFamilyHistory(
    familyId: string,
    sourceProfileId: string,
    targetProfileId: string,
    actorUid: string
  ): Promise<FamilyHistoryItem[]>;
  deleteFamilyHistory(familyId: string, id: string, actorUid: string): Promise<void>;

  listDocuments(familyId: string, profileId: string): Promise<HealthDocument[]>;
  uploadDocument(familyId: string, input: UploadDocumentInput): Promise<HealthDocument>;
  deleteDocument(familyId: string, documentId: string, actorUid: string): Promise<void>;

  exportProfileBundle(familyId: string, profileId: string, actorUid: string): Promise<ProfileExportBundle>;
  listAuditLogs(familyId: string): Promise<AuditLog[]>;
}
