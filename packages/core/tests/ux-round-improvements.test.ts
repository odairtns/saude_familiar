import { describe, expect, it } from "vitest";
import {
  DEMO_USER,
  DemoHealthRepository,
  computeNiceYDomain,
  formatAuditLogEntry,
  formatDateTimePtBr,
  generateRecurringAppointmentDates,
  mapFirebaseAuthError
} from "../src/index.js";

describe("Feature 005 — Core helpers & repository extensions", () => {
  it("traduz erros do Firebase Auth para português sem expor exceção crua", () => {
    expect(mapFirebaseAuthError(new Error("Firebase: Error (auth/email-already-in-use)."))).toContain(
      "já está cadastrado"
    );
    expect(mapFirebaseAuthError({ code: "auth/invalid-credential" })).toContain(
      "E-mail ou senha incorretos"
    );
    expect(mapFirebaseAuthError(new Error("Firebase: Error (auth/unknown-code)."))).not.toContain(
      "Firebase: Error"
    );
  });

  it("formata data/hora e entradas da trilha de auditoria em português legível", () => {
    const dt = formatDateTimePtBr("2026-12-27T14:22:00.000Z");
    expect(dt).toMatch(/\d{2}\/\d{2}\/2026 às \d{2}:\d{2}/);

    const formatted = formatAuditLogEntry(
      {
        id: "audit_1",
        userId: "u1",
        action: "create",
        entity: "medication",
        entityId: "med_123",
        createdAt: "2026-12-27T14:22:00.000Z"
      },
      {
        u1: {
          role: "admin",
          displayName: "Thiago Nogueira",
          email: "thiago@example.com",
          joinedAt: "2026-12-27T10:00:00.000Z"
        }
      }
    );
    expect(formatted.actorLabel).toBe("Thiago Nogueira");
    expect(formatted.description).toBe("cadastrou medicação");
    expect(formatted.description).not.toContain("med_123");
  });

  it("calcula domínio Y arredondado e legível para gráficos de biomarcadores", () => {
    const [minY, maxY] = computeNiceYDomain([0.45, 2.1, 4.5, 5.2]);
    expect(minY).toBe(0);
    expect(maxY).toBeGreaterThanOrEqual(5.5);
    expect(Number.isInteger(maxY) || (maxY * 10) % 5 === 0).toBe(true);
  });

  it("gera datas recorrentes semanais, quinzenais e mensais", () => {
    const weekly = generateRecurringAppointmentDates("2026-12-27T09:30", "weekly", 4);
    expect(weekly).toEqual([
      "2026-12-27T09:30",
      "2027-01-03T09:30",
      "2027-01-10T09:30",
      "2027-01-17T09:30"
    ]);
    const biweekly = generateRecurringAppointmentDates("2026-12-27T15:00", "biweekly", 2);
    expect(biweekly).toEqual(["2026-12-27T15:00", "2027-01-10T15:00"]);
  });

  it("registra check-in de última dose e grava auditoria legível", async () => {
    const repo = new DemoHealthRepository();
    const families = await repo.listUserFamilies(DEMO_USER.uid);
    const fam = families[0];
    const profiles = await repo.listProfiles(fam.id);
    const meds = await repo.listMedications(fam.id, profiles[0].id);

    const updated = await repo.recordMedicationDose(
      fam.id,
      meds[0].id,
      DEMO_USER.uid,
      "Thiago Nogueira",
      "Após o café"
    );
    expect(updated.lastDoseTakenAt).toBeTruthy();
    expect(updated.lastDoseRecordedBy).toBe("Thiago Nogueira");
    expect(updated.lastDoseNotes).toBe("Após o café");

    const logs = await repo.listAuditLogs(fam.id);
    expect(logs[0].actorName).toBe("Thiago Nogueira");
    expect(logs[0].summary).toContain("Registrou dose aplicada");
  });

  it("move perfil e seus registros clínicos entre núcleos onde o usuário é admin", async () => {
    const repo = new DemoHealthRepository();
    const families = await repo.listUserFamilies(DEMO_USER.uid);
    const sourceFam = families[0];
    const targetFam = await repo.createFamily({
      name: "Núcleo Compartilhado Sofia",
      createdBy: DEMO_USER.uid,
      displayName: DEMO_USER.displayName,
      email: DEMO_USER.email
    });

    const sourceProfiles = await repo.listProfiles(sourceFam.id);
    const targetProfile = sourceProfiles[0];
    const result = await repo.moveProfileToFamily(
      sourceFam.id,
      targetFam.id,
      targetProfile.id,
      DEMO_USER.uid
    );

    expect(result.profile.familyId).toBe(targetFam.id);
    expect((await repo.listProfiles(targetFam.id)).some((p) => p.id === targetProfile.id)).toBe(true);
    expect((await repo.listProfiles(sourceFam.id)).some((p) => p.id === targetProfile.id)).toBe(false);
    const movedMeds = await repo.listMedications(targetFam.id, targetProfile.id);
    expect(movedMeds.length).toBe(result.movedCounts.medications);
  });
});
