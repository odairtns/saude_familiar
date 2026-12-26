import { describe, expect, it } from "vitest";
import {
  BLOOD_TYPES,
  DEMO_USER,
  DemoHealthRepository,
  FAMILY_LINEAGES,
  MEDICAL_SPECIALTIES,
  THERAPY_SPECIALTIES,
  createDemoSeedState,
  deduplicateFamilyHistoryCopy,
  formatFamilyHistoryKinshipLabel,
  groupFamilyHistoryByKinship,
  groupVaccines,
  healthProfileSchema,
  inferFamilyLineage,
  resolveFamilyLineage,
  shouldSuggestPerinatalArchive
} from "../src/index.js";

describe("core domain schemas, catalogs and demo repository", () => {
  it("exposes pre-filled catalogs for blood types and specialties", () => {
    expect(BLOOD_TYPES).toContain("O+");
    expect(BLOOD_TYPES).toContain("AB-");
    expect(MEDICAL_SPECIALTIES).toContain("Pediatra");
    expect(MEDICAL_SPECIALTIES).toContain("Endocrinologista");
    expect(MEDICAL_SPECIALTIES).toContain("Hematologista");
    expect(MEDICAL_SPECIALTIES).toContain("Otorrinolaringologista");
    expect(THERAPY_SPECIALTIES).toContain("Fisioterapia");
    expect(THERAPY_SPECIALTIES).toContain("Fonoaudiologia");
  });

  it("validates child profile with perinatal history and 12+ archive suggestion", () => {
    const seed = createDemoSeedState();
    const child = seed.profiles.fam_demo_01[0];
    expect(healthProfileSchema.parse(child).bloodType).toBe("O+");

    expect(
      shouldSuggestPerinatalArchive(
        {
          birthDate: "2022-05-14",
          showPerinatalInSummary: true,
          perinatalHistory: child.perinatalHistory
        },
        new Date("2026-12-22")
      )
    ).toBe(false);

    expect(
      shouldSuggestPerinatalArchive(
        {
          birthDate: "2012-05-14",
          showPerinatalInSummary: true,
          perinatalHistory: child.perinatalHistory
        },
        new Date("2026-12-22")
      )
    ).toBe(true);
  });

  it("protects last admin and supports cascade deletion and family history copy", async () => {
    const repo = new DemoHealthRepository(createDemoSeedState());
    const families = await repo.listUserFamilies(DEMO_USER.uid);
    expect(families).toHaveLength(1);
    const famId = families[0].id;

    await expect(repo.removeMember(famId, DEMO_USER.uid)).rejects.toThrow(/único administrador/i);

    const copied = await repo.copyFamilyHistory(
      famId,
      "prof_demo_child",
      "prof_demo_adult",
      DEMO_USER.uid
    );
    expect(copied.length).toBe(2);

    const copiedAgain = deduplicateFamilyHistoryCopy(
      await repo.listFamilyHistory(famId, "prof_demo_child"),
      await repo.listFamilyHistory(famId, "prof_demo_adult"),
      "prof_demo_adult"
    );
    expect(copiedAgain).toHaveLength(0);

    const bundle = await repo.exportProfileBundle(famId, "prof_demo_child", DEMO_USER.uid);
    expect(bundle.schemaVersion).toBe("1.0.0");
    expect(bundle.profile.perinatalHistory?.birth?.birthWeightGrams).toBe(3120);

    await repo.deleteProfileCascade(famId, "prof_demo_child", DEMO_USER.uid);
    expect(await repo.listProfiles(famId)).toHaveLength(1);
    expect(await repo.listExams(famId, "prof_demo_child")).toHaveLength(0);
  });

  it("groups pending/upcoming vaccines within 30 days separately from applied", () => {
    const seed = createDemoSeedState();
    const grouped = groupVaccines(seed.vaccines.fam_demo_01, new Date("2026-12-22"));
    expect(grouped.pendingOrUpcoming.map((v) => v.id)).toEqual(["vac_01"]);
    expect(grouped.applied.map((v) => v.id)).toEqual(["vac_02"]);
  });

  it("infers, formats without redundancy and distinguishes maternal vs paternal lineage in copy", () => {
    expect(FAMILY_LINEAGES.map((l) => l.value)).toEqual(["maternal", "paternal", "direct"]);
    expect(inferFamilyLineage("Avô Paterno")).toBe("paternal");
    expect(inferFamilyLineage("Mãe")).toBe("maternal");
    expect(inferFamilyLineage("Irmão(ã)")).toBe("direct");

    // Retrocompatibilidade: item legado sem lineage
    expect(resolveFamilyLineage({ kinshipDegree: "Avó Materna" })).toBe("maternal");
    // Sem redundância para rótulos que já trazem Materno/Paterno
    expect(formatFamilyHistoryKinshipLabel({ kinshipDegree: "Avô Paterno", lineage: "paternal" })).toBe(
      "Avô Paterno"
    );
    // Com sufixo claro para parentescos genéricos/Outro
    expect(formatFamilyHistoryKinshipLabel({ kinshipDegree: "Bisavô", lineage: "maternal" })).toBe(
      "Bisavô — Lado Materno"
    );
    expect(formatFamilyHistoryKinshipLabel({ kinshipDegree: "Bisavô", lineage: "paternal" })).toBe(
      "Bisavô — Lado Paterno"
    );

    const now = "2026-12-26T10:00:00.000Z";
    const maternalGreatGrandfather = {
      id: "fh_1",
      profileId: "p1",
      conditionCode: "HIPERTENSAO",
      conditionLabel: "Hipertensão",
      kinshipDegree: "Bisavô",
      lineage: "maternal" as const,
      notes: "",
      createdAt: now,
      updatedAt: now
    };
    const paternalGreatGrandfather = {
      ...maternalGreatGrandfather,
      id: "fh_2",
      lineage: "paternal" as const
    };

    const grouped = groupFamilyHistoryByKinship([maternalGreatGrandfather, paternalGreatGrandfather]);
    expect(Object.keys(grouped)).toEqual(["Bisavô — Lado Materno", "Bisavô — Lado Paterno"]);

    // Cópia entre irmãos distingue Bisavô Materno de Bisavô Paterno
    const copied = deduplicateFamilyHistoryCopy(
      [maternalGreatGrandfather, paternalGreatGrandfather],
      [maternalGreatGrandfather],
      "p2",
      now
    );
    expect(copied).toHaveLength(1);
    expect(copied[0].lineage).toBe("paternal");
  });
});
