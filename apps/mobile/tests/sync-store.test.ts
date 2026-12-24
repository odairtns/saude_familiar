import { describe, expect, it } from "vitest";
import { createDemoSeedState } from "@saude-familiar/core";
import {
  deriveSyncStatus,
  formatLastSyncedLabel,
  getSyncStatusLabel,
  parseOfflineSnapshot,
  serializeOfflineSnapshot,
  type OfflineSnapshotCache
} from "../src/lib/sync-store";

describe("MobileSyncState and OfflineSnapshotCache", () => {
  it("derives all 4 sync badge states accurately", () => {
    expect(
      deriveSyncStatus({ isDemo: true, isConnected: false, isSyncing: false, pendingWritesCount: 0 })
    ).toBe("demo");
    expect(
      deriveSyncStatus({ isDemo: false, isConnected: false, isSyncing: false, pendingWritesCount: 0 })
    ).toBe("offline");
    expect(
      deriveSyncStatus({ isDemo: false, isConnected: true, isSyncing: true, pendingWritesCount: 0 })
    ).toBe("syncing");
    expect(
      deriveSyncStatus({ isDemo: false, isConnected: true, isSyncing: false, pendingWritesCount: 2 })
    ).toBe("offline");
    expect(
      deriveSyncStatus({ isDemo: false, isConnected: true, isSyncing: false, pendingWritesCount: 0 })
    ).toBe("synced");
  });

  it("formats human-readable labels and last synced timestamp", () => {
    expect(getSyncStatusLabel("synced")).toBe("Sincronizado");
    expect(getSyncStatusLabel("offline", 3)).toBe("Offline (3)");
    expect(getSyncStatusLabel("demo")).toBe("Modo Demo");
    expect(formatLastSyncedLabel(null)).toBe("Ainda não sincronizado");
    expect(formatLastSyncedLabel("2026-12-24T14:30:00.000Z")).toMatch(/\d{2}\/\d{2} às \d{2}:\d{2}/);
  });

  it("serializes and parses OfflineSnapshotCache cleanly", () => {
    const seed = createDemoSeedState();
    const fam = seed.families[0];
    const snapshot: OfflineSnapshotCache = {
      familyId: fam.id,
      savedAt: "2026-12-24T14:30:00.000Z",
      family: fam,
      profiles: seed.profiles[fam.id],
      professionals: seed.professionals[fam.id],
      labs: seed.labs[fam.id],
      byProfile: {}
    };
    const raw = serializeOfflineSnapshot(snapshot);
    const parsed = parseOfflineSnapshot(raw);
    expect(parsed?.familyId).toBe(fam.id);
    expect(parsed?.profiles).toHaveLength(2);
    expect(parseOfflineSnapshot("invalid-json")).toBeNull();
  });
});
