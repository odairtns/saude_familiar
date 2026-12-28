import { z } from "zod";
import {
  ALLOWED_DOCUMENT_MIME_TYPES,
  BLOOD_TYPES,
  MAX_DOCUMENT_SIZE_BYTES,
  REGISTRY_TYPES
} from "../catalogs/index.js";

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const familyRoleSchema = z.enum(["admin", "editor", "viewer", "caregiver"]);
export type FamilyRole = z.infer<typeof familyRoleSchema>;

export const assignableFamilyRoleSchema = z.enum(["admin", "editor", "viewer"]);
export type AssignableFamilyRole = z.infer<typeof assignableFamilyRoleSchema>;

export const userProfileSchema = z.object({
  uid: z.string().min(1),
  displayName: z.string().min(1).max(120),
  email: z.string().email(),
  photoUrl: z.string().url().nullable().optional(),
  familyIds: z.array(z.string()).default([]),
  defaultFamilyId: z.string().nullable().optional(),
  themePreference: z.enum(["light", "dark", "system"]).default("light"),
  createdAt: z.string(),
  updatedAt: z.string()
});
export type UserProfile = z.infer<typeof userProfileSchema>;

export const familyMemberSchema = z.object({
  role: familyRoleSchema,
  displayName: z.string().min(1).max(120),
  email: z.string().email(),
  joinedAt: z.string()
});
export type FamilyMember = z.infer<typeof familyMemberSchema>;

export const familySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(2).max(100),
  createdBy: z.string().min(1),
  memberIds: z.array(z.string().min(1)).min(1),
  members: z.record(z.string(), familyMemberSchema),
  createdAt: z.string(),
  updatedAt: z.string()
});
export type Family = z.infer<typeof familySchema>;

export const familyInviteSchema = z.object({
  code: z.string().min(6).max(32),
  familyId: z.string().min(1),
  familyName: z.string().min(1),
  role: assignableFamilyRoleSchema,
  createdBy: z.string().min(1),
  expiresAt: z.string(),
  usedBy: z.string().nullable().optional(),
  usedAt: z.string().nullable().optional(),
  revoked: z.boolean().default(false),
  createdAt: z.string()
});
export type FamilyInvite = z.infer<typeof familyInviteSchema>;

export const perinatalHistorySchema = z.object({
  gestation: z
    .object({
      gestationWeeks: z.number().min(20).max(45).optional(),
      complications: z.string().max(1000).optional(),
      prenatalNotes: z.string().max(2000).optional()
    })
    .optional(),
  birth: z
    .object({
      birthType: z.enum(["normal", "cesarea", "forceps", "outro"]).optional(),
      birthWeightGrams: z.number().min(300).max(7000).optional(),
      birthLengthCm: z.number().min(20).max(75).optional(),
      headCircumferenceCm: z.number().min(15).max(55).optional(),
      apgar1: z.number().int().min(0).max(10).optional(),
      apgar5: z.number().int().min(0).max(10).optional(),
      neededNicu: z.boolean().optional(),
      nicuNotes: z.string().max(1000).optional(),
      neonatalScreenings: z
        .object({
          pezinho: z.string().max(200).optional(),
          orelhinha: z.string().max(200).optional(),
          coracaozinho: z.string().max(200).optional(),
          olhinho: z.string().max(200).optional()
        })
        .optional()
    })
    .optional()
});
export type PerinatalHistory = z.infer<typeof perinatalHistorySchema>;

export const healthProfileSchema = z.object({
  id: z.string().min(1),
  familyId: z.string().min(1),
  profileType: z.enum(["child", "adult"]),
  name: z.string().min(2).max(120),
  birthDate: z.string().regex(isoDateRegex, "Data deve estar no formato YYYY-MM-DD"),
  relationship: z.string().min(1).max(80),
  sex: z.string().min(1).max(40),
  bloodType: z.enum(BLOOD_TYPES).default("Não informado"),
  allergies: z.array(z.string().min(1)).default([]),
  chronicConditions: z.array(z.string().min(1)).default([]),
  emergencyContact: z
    .object({
      name: z.string().max(120).optional(),
      phone: z.string().max(40).optional(),
      relationship: z.string().max(60).optional()
    })
    .optional(),
  perinatalHistory: perinatalHistorySchema.nullable().optional(),
  showPerinatalInSummary: z.boolean(),
  notes: z.string().max(2000).default(""),
  createdAt: z.string(),
  updatedAt: z.string()
});
export type HealthProfile = z.infer<typeof healthProfileSchema>;

export const professionalSchema = z.object({
  id: z.string().min(1),
  category: z.enum(["medical", "therapy", "dental"]),
  name: z.string().min(2).max(120),
  specialty: z.string().min(2).max(100),
  registryType: z.enum(REGISTRY_TYPES).optional(),
  registryNumber: z.string().max(40).optional(),
  phone: z.string().max(40).optional(),
  whatsapp: z.string().max(40).optional(),
  email: z.string().email().or(z.literal("")).optional(),
  address: z.string().max(300).optional(),
  rating: z.number().int().min(1).max(5).optional(),
  notes: z.string().max(2000).default(""),
  createdAt: z.string(),
  updatedAt: z.string()
});
export type Professional = z.infer<typeof professionalSchema>;

export const labSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(2).max(120),
  type: z.enum(["lab", "imaging_center", "hospital", "clinic"]).default("lab"),
  phone: z.string().max(40).optional(),
  address: z.string().max(300).optional(),
  notes: z.string().max(1000).default(""),
  scope: z.enum(["global", "family"]).optional(),
  createdBy: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string()
});
export type Lab = z.infer<typeof labSchema>;

export const examSchema = z.object({
  id: z.string().min(1),
  profileId: z.string().min(1),
  professionalId: z.string().optional(),
  professionalName: z.string().optional(),
  labId: z.string().optional(),
  labName: z.string().optional(),
  category: z.enum(["lab", "imaging", "clinical_report"]),
  examTypeCode: z.string().min(1),
  examTypeLabel: z.string().min(1),
  title: z.string().min(2).max(180),
  examDate: z.string().regex(isoDateRegex),
  summary: z.string().max(2000).default(""),
  notes: z.string().max(2000).default(""),
  createdAt: z.string(),
  updatedAt: z.string()
});
export type Exam = z.infer<typeof examSchema>;

export const examResultSchema = z.object({
  id: z.string().min(1),
  examId: z.string().min(1),
  profileId: z.string().min(1),
  labId: z.string().optional(),
  labName: z.string().optional(),
  biomarkerCode: z.string().min(1),
  biomarkerStandardName: z.string().min(1),
  rawName: z.string().min(1),
  valueNumeric: z.number().nullable().optional(),
  valueText: z.string().max(120).optional(),
  unit: z.string().max(40).default(""),
  refMin: z.number().nullable().optional(),
  refMax: z.number().nullable().optional(),
  isOutOfRange: z.boolean().default(false),
  measuredAt: z.string().regex(isoDateRegex),
  createdAt: z.string()
});
export type ExamResult = z.infer<typeof examResultSchema>;

export const medicationSchema = z.object({
  id: z.string().min(1),
  profileId: z.string().min(1),
  professionalId: z.string().optional(),
  professionalName: z.string().optional(),
  name: z.string().min(2).max(140),
  dosage: z.string().min(1).max(100),
  frequency: z.string().min(1).max(120),
  reason: z.string().max(180).optional(),
  startDate: z.string().regex(isoDateRegex),
  endDate: z.string().regex(isoDateRegex).or(z.literal("")).optional(),
  isActive: z.boolean().default(true),
  sideEffects: z.string().max(1000).default(""),
  notes: z.string().max(2000).default(""),
  lastDoseTakenAt: z.string().optional(),
  lastDoseRecordedBy: z.string().max(120).optional(),
  lastDoseNotes: z.string().max(240).optional(),
  createdAt: z.string(),
  updatedAt: z.string()
});
export type Medication = z.infer<typeof medicationSchema>;

export const vaccineSchema = z.object({
  id: z.string().min(1),
  profileId: z.string().min(1),
  name: z.string().min(2).max(140),
  dose: z.string().min(1).max(80),
  appliedDate: z.string().regex(isoDateRegex).or(z.literal("")).optional(),
  nextDoseDate: z.string().regex(isoDateRegex).or(z.literal("")).optional(),
  lot: z.string().max(60).optional(),
  manufacturer: z.string().max(100).optional(),
  location: z.string().max(140).optional(),
  notes: z.string().max(1000).default(""),
  createdAt: z.string(),
  updatedAt: z.string()
});
export type Vaccine = z.infer<typeof vaccineSchema>;

export const appointmentSchema = z.object({
  id: z.string().min(1),
  profileId: z.string().min(1),
  professionalId: z.string().optional(),
  professionalName: z.string().optional(),
  startsAt: z.string().min(1),
  location: z.string().max(200).default(""),
  reason: z.string().min(2).max(200),
  conductSummary: z.string().max(2000).default(""),
  status: z.enum(["scheduled", "completed", "canceled"]).default("scheduled"),
  recurrencePattern: z.enum(["none", "weekly", "biweekly", "monthly"]).optional(),
  recurrenceGroupId: z.string().optional(),
  notes: z.string().max(2000).default(""),
  createdAt: z.string(),
  updatedAt: z.string()
});
export type Appointment = z.infer<typeof appointmentSchema>;

export const surgeryHospitalizationSchema = z.object({
  id: z.string().min(1),
  profileId: z.string().min(1),
  professionalId: z.string().optional(),
  professionalName: z.string().optional(),
  type: z.enum(["surgery", "hospitalization"]),
  title: z.string().min(2).max(180),
  startDate: z.string().regex(isoDateRegex),
  endDate: z.string().regex(isoDateRegex).or(z.literal("")).optional(),
  hospital: z.string().min(2).max(160),
  reason: z.string().min(2).max(300),
  complications: z.string().max(1000).default(""),
  summary: z.string().max(2000).default(""),
  notes: z.string().max(2000).default(""),
  createdAt: z.string(),
  updatedAt: z.string()
});
export type SurgeryHospitalization = z.infer<typeof surgeryHospitalizationSchema>;

export const familyLineageSchema = z.enum(["maternal", "paternal", "direct"]);

export const familyHistoryItemSchema = z.object({
  id: z.string().min(1),
  profileId: z.string().min(1),
  conditionCode: z.string().min(1),
  conditionLabel: z.string().min(2).max(120),
  kinshipDegree: z.string().min(2).max(80),
  lineage: familyLineageSchema.optional(),
  notes: z.string().max(1000).default(""),
  createdAt: z.string(),
  updatedAt: z.string()
});
export type FamilyHistoryItem = z.infer<typeof familyHistoryItemSchema>;

export const relatedDocumentCollectionSchema = z.enum([
  "exams",
  "vaccines",
  "appointments",
  "medications",
  "surgeriesHospitalizations"
]);
export type RelatedDocumentCollection = z.infer<typeof relatedDocumentCollectionSchema>;

export const healthDocumentSchema = z.object({
  id: z.string().min(1),
  profileId: z.string().min(1),
  relatedCollection: relatedDocumentCollectionSchema,
  relatedId: z.string().min(1),
  fileName: z.string().min(1).max(200),
  mimeType: z.enum(ALLOWED_DOCUMENT_MIME_TYPES),
  storagePath: z.string().min(1),
  downloadUrl: z.string().optional(),
  sizeBytes: z.number().int().positive().max(MAX_DOCUMENT_SIZE_BYTES),
  uploadedBy: z.string().min(1),
  createdAt: z.string()
});
export type HealthDocument = z.infer<typeof healthDocumentSchema>;

export const auditLogSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  actorName: z.string().max(120).optional(),
  actorEmail: z.string().max(200).optional(),
  action: z.enum(["create", "update", "delete", "export", "move"]),
  entity: z.string().min(1),
  entityId: z.string().min(1),
  summary: z.string().max(240).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  createdAt: z.string()
});
export type AuditLog = z.infer<typeof auditLogSchema>;

export interface DossierSectionSelection {
  perinatal: boolean;
  medications: boolean;
  exams: boolean;
  vaccines: boolean;
  surgeries: boolean;
  appointments: boolean;
  professionals: boolean;
  familyHistory: boolean;
}

export const DEFAULT_DOSSIER_SECTIONS: DossierSectionSelection = {
  perinatal: true,
  medications: true,
  exams: true,
  vaccines: true,
  surgeries: true,
  appointments: true,
  professionals: true,
  familyHistory: true
};

export interface ExtractedBiomarkerSuggestion {
  rawName: string;
  biomarkerCode: string;
  biomarkerStandardName: string;
  valueNumeric: number | null;
  valueText: string;
  unit: string;
  refMin: number | null;
  refMax: number | null;
  isOutOfRange: boolean;
  measuredAt?: string | null;
  confidence: "high" | "medium" | "low";
}

export interface ExamExtractionResponse {
  documentKind?: "laudo_evolutivo" | "laudo_completo" | "outro";
  examDate: string | null;
  suggestedTitle: string;
  suggestedCategory: "lab" | "imaging" | "clinical_report";
  suggestedExamTypeCode: string;
  suggestedLabName: string | null;
  suggestedProfessionalName?: string | null;
  summary: string;
  warnings: string[];
  biomarkers: ExtractedBiomarkerSuggestion[];
}

export interface ExtractedVaccineSuggestion {
  name: string;
  dose: string;
  appliedDate: string;
  nextDoseDate: string;
  lot: string;
  manufacturer: string;
  location: string;
  notes: string;
}

export interface VaccineExtractionResponse {
  warnings: string[];
  vaccines: ExtractedVaccineSuggestion[];
}

export interface ProfileExportBundle {
  schemaVersion: "1.0.0";
  exportedAt: string;
  disclaimer: string;
  family: { id: string; name: string };
  profile: HealthProfile;
  medications: Medication[];
  vaccines: Vaccine[];
  exams: Exam[];
  examResults: ExamResult[];
  appointments: Appointment[];
  surgeriesHospitalizations: SurgeryHospitalization[];
  familyHistory: FamilyHistoryItem[];
  professionals: Professional[];
  labs: Lab[];
  documents: HealthDocument[];
}
