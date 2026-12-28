import { describe, expect, it } from "vitest";
import { DEMO_USER, DemoHealthRepository } from "../src/index.js";

describe("Feature 006 — Global labs & defaultFamilyId", () => {
  it("compartilha laboratórios cadastrados globalmente entre múltiplos núcleos familiares", async () => {
    const repo = new DemoHealthRepository();
    const families = await repo.listUserFamilies(DEMO_USER.uid);
    const famA = families[0];
    const famB = await repo.createFamily({
      name: "Segundo Núcleo",
      createdBy: DEMO_USER.uid,
      displayName: DEMO_USER.displayName,
      email: DEMO_USER.email
    });

    const created = await repo.saveLab(
      famA.id,
      { name: "Salomão Zoppi / Delboni", type: "lab", notes: "" },
      DEMO_USER.uid
    );
    expect(created.scope).toBe("global");

    const labsInB = await repo.listLabs(famB.id);
    expect(labsInB.some((l) => l.name === "Salomão Zoppi / Delboni")).toBe(true);
  });

  it("persiste e recupera defaultFamilyId por usuário", async () => {
    const repo = new DemoHealthRepository();
    expect(await repo.getDefaultFamilyId(DEMO_USER.uid)).toBeNull();
    await repo.setDefaultFamilyId(DEMO_USER.uid, "fam_custom_99");
    expect(await repo.getDefaultFamilyId(DEMO_USER.uid)).toBe("fam_custom_99");
  });
});
