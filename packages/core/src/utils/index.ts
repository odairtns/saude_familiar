import { FAMILY_LINEAGES, NON_DIAGNOSTIC_DISCLAIMER, type FamilyLineage } from "../catalogs/index.js";
import type {
  Appointment,
  AuditLog,
  Exam,
  ExamResult,
  Family,
  FamilyHistoryItem,
  FamilyMember,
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

export function formatDateTimePtBr(isoStr?: string | null): string {
  if (!isoStr) return "—";
  const date = new Date(isoStr);
  if (Number.isNaN(date.getTime())) return formatDatePtBr(isoStr);
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = date.getFullYear();
  const hh = String(date.getHours()).padStart(2, "0");
  const min = String(date.getMinutes()).padStart(2, "0");
  return `${dd}/${mm}/${yyyy} às ${hh}:${min}`;
}

export function mapFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code ?? "")
      : "";
  const message = error instanceof Error ? error.message : String(error ?? "");
  const combined = `${code} ${message}`;

  if (combined.includes("auth/email-already-in-use")) {
    return "Este e-mail já está cadastrado. Tente entrar com sua senha ou recuperar o acesso.";
  }
  if (
    combined.includes("auth/invalid-credential") ||
    combined.includes("auth/wrong-password") ||
    combined.includes("auth/user-not-found")
  ) {
    return "E-mail ou senha incorretos. Confira os dados ou clique em \"Esqueci minha senha\".";
  }
  if (combined.includes("auth/weak-password")) {
    return "A senha precisa ter pelo menos 6 caracteres.";
  }
  if (combined.includes("auth/invalid-email")) {
    return "Informe um endereço de e-mail válido.";
  }
  if (combined.includes("auth/too-many-requests")) {
    return "Muitas tentativas seguidas. Aguarde alguns minutos e tente novamente.";
  }
  if (combined.includes("auth/popup-closed-by-user") || combined.includes("auth/cancelled-popup-request")) {
    return "A janela de login com o Google foi fechada antes de concluir.";
  }
  if (combined.includes("auth/network-request-failed")) {
    return "Sem conexão com a internet. Verifique sua rede e tente novamente.";
  }
  if (combined.includes("Firebase: Error")) {
    return "Não foi possível concluir a autenticação. Verifique seus dados e tente novamente.";
  }
  return message || "Não foi possível concluir a autenticação.";
}

const AUDIT_ACTION_VERBS: Record<AuditLog["action"], string> = {
  create: "cadastrou",
  update: "atualizou",
  delete: "excluiu",
  export: "exportou",
  move: "moveu"
};

const AUDIT_ENTITY_LABELS: Record<string, string> = {
  family: "núcleo familiar",
  invite: "convite familiar",
  profile: "ficha de perfil",
  professional: "especialista",
  lab: "laboratório/clínica",
  exam: "exame/laudo",
  medication: "medicação",
  vaccine: "vacina",
  appointment: "consulta",
  surgeryHospitalization: "cirurgia/internação",
  familyHistory: "histórico familiar",
  familyHistoryCopy: "cópia de histórico familiar",
  document: "documento anexo"
};

export function formatAuditLogEntry(
  log: AuditLog,
  members?: Record<string, FamilyMember>
): { actorLabel: string; description: string; dateTimeLabel: string } {
  const member = members?.[log.userId];
  const actorLabel =
    log.actorName?.trim() ||
    member?.displayName?.trim() ||
    log.actorEmail?.trim() ||
    member?.email?.trim() ||
    "Responsável";

  const verb = AUDIT_ACTION_VERBS[log.action] ?? "registrou ação em";
  const entityLabel = AUDIT_ENTITY_LABELS[log.entity] ?? log.entity;
  const description = log.summary?.trim() || `${verb} ${entityLabel}`;

  return {
    actorLabel,
    description,
    dateTimeLabel: formatDateTimePtBr(log.createdAt)
  };
}

export function computeNiceYDomain(values: number[]): [number, number] {
  const finite = values.filter((v) => typeof v === "number" && Number.isFinite(v));
  if (finite.length === 0) return [0, 10];
  const minVal = Math.min(...finite);
  const maxVal = Math.max(...finite);
  const span = maxVal - minVal;
  const rawStep = span > 0 ? span / 4 : Math.max(Math.abs(maxVal) * 0.25, 1);

  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const normalized = rawStep / magnitude;
  let niceFraction = 1;
  if (normalized <= 1) niceFraction = 1;
  else if (normalized <= 2) niceFraction = 2;
  else if (normalized <= 5) niceFraction = 5;
  else niceFraction = 10;

  const step = niceFraction * magnitude;
  const niceMin = Math.max(0, Math.floor((minVal - step * 0.4) / step) * step);
  let niceMax = Math.ceil((maxVal + step * 0.4) / step) * step;
  if (niceMax <= niceMin) niceMax = niceMin + step;

  const decimals = step < 1 ? Math.min(2, Math.ceil(-Math.log10(step))) : 0;
  return [Number(niceMin.toFixed(decimals)), Number(niceMax.toFixed(decimals))];
}

export function generateRecurringAppointmentDates(
  startLocalDateTime: string,
  pattern: "weekly" | "biweekly" | "monthly",
  count: number
): string[] {
  const safeCount = Math.max(1, Math.min(24, Math.floor(count)));
  const base = new Date(startLocalDateTime);
  if (Number.isNaN(base.getTime())) return [startLocalDateTime];

  const hasTime = startLocalDateTime.includes("T");
  const results: string[] = [];

  for (let i = 0; i < safeCount; i += 1) {
    const next = new Date(base.getTime());
    if (pattern === "weekly") {
      next.setDate(base.getDate() + i * 7);
    } else if (pattern === "biweekly") {
      next.setDate(base.getDate() + i * 14);
    } else {
      next.setMonth(base.getMonth() + i);
    }
    const yyyy = next.getFullYear();
    const mm = String(next.getMonth() + 1).padStart(2, "0");
    const dd = String(next.getDate()).padStart(2, "0");
    if (hasTime) {
      const hh = String(next.getHours()).padStart(2, "0");
      const min = String(next.getMinutes()).padStart(2, "0");
      results.push(`${yyyy}-${mm}-${dd}T${hh}:${min}`);
    } else {
      results.push(`${yyyy}-${mm}-${dd}`);
    }
  }
  return results;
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
