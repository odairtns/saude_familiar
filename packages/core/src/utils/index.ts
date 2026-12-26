import { FAMILY_LINEAGES, NON_DIAGNOSTIC_DISCLAIMER, type FamilyLineage } from "../catalogs/index.js";
import type {
  Appointment,
  Exam,
  ExamResult,
  Family,
  FamilyHistoryItem,
  HealthDocument,
  HealthProfile,
  Lab,
  Medication,
  Professional,
  ProfileExportBundle,
  SurgeryHospitalization,
  Vaccine
} from "../schemas/index.js";

export function generateId(prefix = "id"): string {
  const randomPart = Math.random().toString(36).slice(2, 10);
  const timePart = Date.now().toString(36);
  return `${prefix}_${timePart}_${randomPart}`;
}

export function generateInviteCode(length = 8): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let result = "";
  for (let i = 0; i < length; i += 1) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

export function calculateAgeYears(birthDate: string, now = new Date()): number {
  const [year, month, day] = birthDate.split("-").map(Number);
  if (!year || !month || !day) return 0;
  let age = now.getFullYear() - year;
  const monthDiff = now.getMonth() + 1 - month;
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < day)) {
    age -= 1;
  }
  return Math.max(0, age);
}

export function formatAgeLabel(birthDate: string, now = new Date()): string {
  const years = calculateAgeYears(birthDate, now);
  if (years >= 2) {
    return `${years} anos`;
  }
  const [year, month, day] = birthDate.split("-").map(Number);
  if (!year || !month || !day) return "0 meses";
  let months = (now.getFullYear() - year) * 12 + (now.getMonth() + 1 - month);
  if (now.getDate() < day) months -= 1;
  months = Math.max(0, months);
  if (months === 1) return "1 mês";
  return `${months} meses`;
}

export function shouldSuggestPerinatalArchive(
  profile: Pick<HealthProfile, "birthDate" | "showPerinatalInSummary" | "perinatalHistory">,
  now = new Date()
): boolean {
  if (!profile.showPerinatalInSummary || !profile.perinatalHistory) {
    return false;
  }
  return calculateAgeYears(profile.birthDate, now) >= 12;
}

export function isVaccinePendingOrUpcoming(vaccine: Vaccine, now = new Date()): boolean {
  if (!vaccine.appliedDate) {
    return true;
  }
  if (!vaccine.nextDoseDate) {
    return false;
  }
  const target = new Date(`${vaccine.nextDoseDate}T23:59:59`);
  const limit = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  return target.getTime() <= limit.getTime();
}

export function groupVaccines(
  vaccines: Vaccine[],
  now = new Date()
): { pendingOrUpcoming: Vaccine[]; applied: Vaccine[] } {
  const pendingOrUpcoming: Vaccine[] = [];
  const applied: Vaccine[] = [];
  for (const vaccine of vaccines) {
    if (isVaccinePendingOrUpcoming(vaccine, now)) {
      pendingOrUpcoming.push(vaccine);
    } else {
      applied.push(vaccine);
    }
  }
  pendingOrUpcoming.sort((a, b) => (a.nextDoseDate || "").localeCompare(b.nextDoseDate || ""));
  applied.sort((a, b) => (b.appliedDate || "").localeCompare(a.appliedDate || ""));
  return { pendingOrUpcoming, applied };
}

export function inferFamilyLineage(kinshipDegree: string): FamilyLineage {
  const normalized = kinshipDegree
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
  if (normalized.includes("matern") || normalized === "mae") {
    return "maternal";
  }
  if (normalized.includes("patern") || normalized === "pai") {
    return "paternal";
  }
  return "direct";
}

export function resolveFamilyLineage(
  item: Pick<FamilyHistoryItem, "kinshipDegree" | "lineage">
): FamilyLineage {
  return item.lineage ?? inferFamilyLineage(item.kinshipDegree);
}

export function getFamilyLineageShortLabel(lineage: FamilyLineage): string {
  return FAMILY_LINEAGES.find((l) => l.value === lineage)?.shortLabel ?? "Direto";
}

export function formatFamilyHistoryKinshipLabel(
  item: Pick<FamilyHistoryItem, "kinshipDegree" | "lineage">
): string {
  const kinship = (item.kinshipDegree || "Outro").trim();
  const normalized = kinship
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  const lineage = resolveFamilyLineage(item);
  if (lineage === "direct") return kinship;
  if (
    normalized.includes("matern") ||
    normalized.includes("patern") ||
    normalized === "mae" ||
    normalized === "pai"
  ) {
    return kinship;
  }
  return `${kinship} — ${getFamilyLineageShortLabel(lineage)}`;
}

export function groupFamilyHistoryByKinship(
  items: FamilyHistoryItem[]
): Record<string, FamilyHistoryItem[]> {
  return items.reduce<Record<string, FamilyHistoryItem[]>>((acc, item) => {
    const key = formatFamilyHistoryKinshipLabel(item);
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});
}

export function deduplicateFamilyHistoryCopy(
  sourceItems: FamilyHistoryItem[],
  existingTargetItems: FamilyHistoryItem[],
  targetProfileId: string,
  nowIso = new Date().toISOString()
): FamilyHistoryItem[] {
  const makeKey = (item: Pick<FamilyHistoryItem, "conditionLabel" | "kinshipDegree" | "lineage">) =>
    `${item.conditionLabel.trim().toLowerCase()}::${item.kinshipDegree.trim().toLowerCase()}::${resolveFamilyLineage(item)}`;

  const existingKeys = new Set(existingTargetItems.map(makeKey));
  const created: FamilyHistoryItem[] = [];
  for (const item of sourceItems) {
    const key = makeKey(item);
    if (existingKeys.has(key)) continue;
    existingKeys.add(key);
    created.push({
      ...item,
      id: generateId("fh"),
      profileId: targetProfileId,
      lineage: item.lineage ?? resolveFamilyLineage(item),
      createdAt: nowIso,
      updatedAt: nowIso
    });
  }
  return created;
}

export function formatDatePtBr(dateStr?: string | null): string {
  if (!dateStr) return "—";
  const datePart = dateStr.slice(0, 10);
  const [y, m, d] = datePart.split("-");
  if (!y || !m || !d) return dateStr;
  return `${d}/${m}/${y}`;
}

export function buildProfileExportBundle(params: {
  family: Pick<Family, "id" | "name">;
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
}): ProfileExportBundle {
  return {
    schemaVersion: "1.0.0",
    exportedAt: new Date().toISOString(),
    disclaimer: NON_DIAGNOSTIC_DISCLAIMER,
    family: { id: params.family.id, name: params.family.name },
    profile: params.profile,
    medications: params.medications,
    vaccines: params.vaccines,
    exams: params.exams,
    examResults: params.examResults,
    appointments: params.appointments,
    surgeriesHospitalizations: params.surgeriesHospitalizations,
    familyHistory: params.familyHistory,
    professionals: params.professionals,
    labs: params.labs,
    documents: params.documents
  };
}
