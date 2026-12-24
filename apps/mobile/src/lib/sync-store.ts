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
  SurgeryHospitalization,
  Vaccine
} from "@saude-familiar/core";

export type SyncBadgeStatus = "synced" | "syncing" | "offline" | "demo";

export interface MobileSyncState {
  status: SyncBadgeStatus;
  isConnected: boolean;
  lastSyncedAt: string | null;
  pendingWritesCount: number;
  lastError: string | null;
}

export interface ProfileClinicalSnapshot {
  medications: Medication[];
  vaccines: Vaccine[];
  exams: Exam[];
  examResults: ExamResult[];
  appointments: Appointment[];
  surgeriesHospitalizations: SurgeryHospitalization[];
  familyHistory: FamilyHistoryItem[];
  documents: HealthDocument[];
}

export interface OfflineSnapshotCache {
  familyId: string;
  savedAt: string;
  family: Family;
  profiles: HealthProfile[];
  professionals: Professional[];
  labs: Lab[];
  byProfile: Record<string, ProfileClinicalSnapshot>;
}

export function deriveSyncStatus(params: {
  isDemo: boolean;
  isConnected: boolean;
  isSyncing: boolean;
  pendingWritesCount: number;
}): SyncBadgeStatus {
  if (params.isDemo) return "demo";
  if (!params.isConnected) return "offline";
  if (params.isSyncing) return "syncing";
  if (params.pendingWritesCount > 0) return "offline";
  return "synced";
}

export function getSyncStatusLabel(status: SyncBadgeStatus, pendingWritesCount = 0): string {
  switch (status) {
    case "demo":
      return "Modo Demo";
    case "syncing":
      return "Sincronizando...";
    case "offline":
      return pendingWritesCount > 0 ? `Offline (${pendingWritesCount})` : "Offline";
    case "synced":
      return "Sincronizado";
  }
}

export function formatLastSyncedLabel(lastSyncedAt: string | null): string {
  if (!lastSyncedAt) return "Ainda não sincronizado";
  const d = new Date(lastSyncedAt);
  if (Number.isNaN(d.getTime())) return "Ainda não sincronizado";
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  return `${day}/${month} às ${hours}:${minutes}`;
}

export function createInitialSyncState(isDemo: boolean): MobileSyncState {
  return {
    status: isDemo ? "demo" : "synced",
    isConnected: true,
    lastSyncedAt: null,
    pendingWritesCount: 0,
    lastError: null
  };
}

export function serializeOfflineSnapshot(snapshot: OfflineSnapshotCache): string {
  return JSON.stringify(snapshot);
}

export function parseOfflineSnapshot(raw: string | null): OfflineSnapshotCache | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as OfflineSnapshotCache;
    if (!parsed || typeof parsed.familyId !== "string" || !parsed.family) return null;
    return parsed;
  } catch {
    return null;
  }
}
