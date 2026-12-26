import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  DEMO_USER,
  DemoHealthRepository,
  createDemoSeedState
} from "../src/index.js";

const REPO_ROOT = path.resolve(import.meta.dirname, "../../..");

describe("Fase 3 — Testes Integrados de Segurança Multi-Família, Papéis, LGPD e Regras Firebase", () => {
  it("isola dados clínicos entre dois núcleos familiares distintos", async () => {
    const repo = new DemoHealthRepository(createDemoSeedState());

    const familyB = await repo.createFamily({
      name: "Família Secundária",
      createdBy: "user_b",
      displayName: "Responsável B",
      email: "b@exemplo.local"
    });

    const profB = await repo.saveProfile(
      familyB.id,
      {
        profileType: "adult",
        name: "Paciente B",
        birthDate: "1988-03-10",
        relationship: "Titular (Eu)",
        sex: "Masculino",
        bloodType: "B+",
        allergies: ["Penicilina"],
        chronicConditions: [],
        perinatalHistory: null,
        showPerinatalInSummary: false,
        notes: ""
      },
      "user_b"
    );

    const famAList = await repo.listUserFamilies(DEMO_USER.uid);
    const famBList = await repo.listUserFamilies("user_b");

    expect(famAList.map((f) => f.id)).toEqual(["fam_demo_01"]);
    expect(famBList.map((f) => f.id)).toEqual([familyB.id]);

    const profilesA = await repo.listProfiles("fam_demo_01");
    const profilesB = await repo.listProfiles(familyB.id);

    expect(profilesA.some((p) => p.id === profB.id)).toBe(false);
    expect(profilesB.map((p) => p.id)).toEqual([profB.id]);
  });

  it("valida ciclo de convites (criação, listagem e revogação) e proteção do último admin", async () => {
    const repo = new DemoHealthRepository(createDemoSeedState());
    const famId = "fam_demo_01";

    const invite = await repo.createInvite(famId, "Família Exemplo", "viewer", DEMO_USER.uid);
    expect(invite.code.length).toBeGreaterThanOrEqual(6);
    expect(invite.revoked).toBe(false);
    expect(invite.role).toBe("viewer");

    const activeInvites = await repo.listInvites(famId);
    expect(activeInvites.some((i) => i.code === invite.code)).toBe(true);

    // Revogação do convite
    await repo.revokeInvite(famId, invite.code);
    const afterRevoke = await repo.listInvites(famId);
    expect(afterRevoke.find((i) => i.code === invite.code)?.revoked).toBe(true);

    // Proteção do último admin contra rebaixamento ou remoção
    await expect(repo.updateMemberRole(famId, DEMO_USER.uid, "viewer")).rejects.toThrow(
      /único administrador/i
    );
    await expect(repo.removeMember(famId, DEMO_USER.uid)).rejects.toThrow(/único administrador/i);
  });

  it("exporta pacote completo LGPD e registra exclusão em cascata na trilha de auditoria", async () => {
    const repo = new DemoHealthRepository(createDemoSeedState());
    const famId = "fam_demo_01";
    const profileId = "prof_demo_child";

    const bundle = await repo.exportProfileBundle(famId, profileId, DEMO_USER.uid);
    expect(bundle.profile.id).toBe(profileId);
    expect(bundle.medications.length).toBeGreaterThan(0);
    expect(bundle.exams.length).toBeGreaterThan(0);
    expect(bundle.vaccines.length).toBeGreaterThan(0);
    expect(bundle.familyHistory.length).toBeGreaterThan(0);

    await repo.deleteProfileCascade(famId, profileId, DEMO_USER.uid);

    expect(await repo.listMedications(famId, profileId)).toHaveLength(0);
    expect(await repo.listVaccines(famId, profileId)).toHaveLength(0);
    expect(await repo.listExams(famId, profileId)).toHaveLength(0);
    expect(await repo.listExamResults(famId, profileId)).toHaveLength(0);
    expect(await repo.listAppointments(famId, profileId)).toHaveLength(0);
    expect(await repo.listFamilyHistory(famId, profileId)).toHaveLength(0);

    const logs = await repo.listAuditLogs(famId);
    expect(logs.some((l) => l.action === "export")).toBe(true);
    expect(logs.some((l) => l.action === "delete" && l.entityId === profileId)).toBe(true);
  });

  it("garante contratos estruturais de segurança em firebase/firestore.rules e firebase/storage.rules", () => {
    const firestoreRules = fs.readFileSync(
      path.join(REPO_ROOT, "firebase", "firestore.rules"),
      "utf8"
    );
    const storageRules = fs.readFileSync(
      path.join(REPO_ROOT, "firebase", "storage.rules"),
      "utf8"
    );

    // Firestore: isolamento por families/{familyId}, compatibilidade com array-contains em memberIds, papéis e auditLogs imutáveis
    expect(firestoreRules).toContain("match /families/{familyId}");
    expect(firestoreRules).toContain("request.auth.uid in resource.data.memberIds");
    expect(firestoreRules).toContain("isFamilyMember(familyId)");
    expect(firestoreRules).toContain("canWriteClinical(familyId)");
    expect(firestoreRules).toContain("isAdmin(familyId)");
    expect(firestoreRules).toContain("allow update, delete: if false");

    // Storage: caminho privado families/{familyId}/documents/..., limite de 10 MB e MIME types seguros
    expect(storageRules).toContain("match /families/{familyId}/documents/{documentId}/{fileName}");
    expect(storageRules).toContain("10 * 1024 * 1024");
    expect(storageRules).toContain("application/pdf");
    expect(storageRules).toContain("image/jpeg");
    expect(storageRules).toContain("image/png");
    expect(storageRules).toContain("image/webp");
  });
});
