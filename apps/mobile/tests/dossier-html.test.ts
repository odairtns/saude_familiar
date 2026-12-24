import { describe, expect, it } from "vitest";
import { NON_DIAGNOSTIC_DISCLAIMER, createDemoSeedState } from "@saude-familiar/core";
import { buildDossierHtml } from "../src/lib/dossier-html";

describe("buildDossierHtml", () => {
  it("includes perinatal block only when showPerinatalInSummary is true", () => {
    const seed = createDemoSeedState();
    const famId = "fam_demo_01";
    const child = seed.profiles[famId][0];

    const withPerinatal = buildDossierHtml({
      familyName: "Família Exemplo",
      profile: { ...child, showPerinatalInSummary: true },
      medications: seed.medications[famId],
      vaccines: seed.vaccines[famId],
      exams: seed.exams[famId],
      examResults: seed.examResults[famId],
      appointments: seed.appointments[famId],
      surgeriesHospitalizations: seed.surgeriesHospitalizations[famId],
      familyHistory: seed.familyHistory[famId].filter((i) => i.profileId === child.id)
    });

    expect(withPerinatal).toContain("Dados Gestacionais e Perinatais");
    expect(withPerinatal).toContain("Avó Materna");
    expect(withPerinatal).toContain(NON_DIAGNOSTIC_DISCLAIMER);

    const archivedPerinatal = buildDossierHtml({
      familyName: "Família Exemplo",
      profile: { ...child, showPerinatalInSummary: false },
      medications: [],
      vaccines: [],
      exams: [],
      examResults: [],
      appointments: [],
      surgeriesHospitalizations: [],
      familyHistory: []
    });

    expect(archivedPerinatal).not.toContain("Dados Gestacionais e Perinatais");
  });
});
