import { describe, expect, it, vi } from "vitest";
import { handleAcceptInvite } from "../src/lib/api/invite-accept";

function buildMockAdmin(opts: {
  familyExists?: boolean;
  inviteExists?: boolean;
  invite?: Record<string, unknown>;
  members?: Record<string, unknown>;
}) {
  const commit = vi.fn().mockResolvedValue(undefined);
  const update = vi.fn();
  const set = vi.fn();
  return {
    app: {} as never,
    auth: {} as never,
    db: {
      batch: () => ({ update, set, commit }),
      collection: () => ({
        doc: () => ({
          get: async () => ({
            exists: opts.familyExists ?? true,
            data: () => ({
              id: "fam_1",
              name: "Família Teste",
              memberIds: Object.keys(opts.members ?? { owner: {} }),
              members: opts.members ?? { owner: { role: "admin" } }
            })
          }),
          collection: () => ({
            doc: () => ({
              get: async () => ({
                exists: opts.inviteExists ?? true,
                data: () => ({
                  code: "ABCD1234",
                  familyId: "fam_1",
                  familyName: "Família Teste",
                  role: "editor",
                  expiresAt: new Date(Date.now() + 86400_000).toISOString(),
                  revoked: false,
                  usedBy: null,
                  ...(opts.invite ?? {})
                })
              })
            })
          })
        })
      })
    } as never
  };
}

describe("POST /api/families/invite/accept", () => {
  it("returns 401 when bearer token is missing or invalid", async () => {
    const req = new Request("http://localhost/api/families/invite/accept", {
      method: "POST",
      body: JSON.stringify({ familyId: "fam_1", code: "ABCD1234" })
    });
    const res = await handleAcceptInvite(req, {
      verifyToken: async () => null,
      getAdmin: () => buildMockAdmin({})
    });
    expect(res.status).toBe(401);
  });

  it("returns 410 when invite is expired or revoked", async () => {
    const req = new Request("http://localhost/api/families/invite/accept", {
      method: "POST",
      headers: { authorization: "Bearer valid" },
      body: JSON.stringify({ familyId: "fam_1", code: "ABCD1234" })
    });
    const res = await handleAcceptInvite(req, {
      verifyToken: async () => ({ uid: "u2", email: "u2@test.com", name: "User 2" }),
      getAdmin: () =>
        buildMockAdmin({
          invite: { expiresAt: new Date(Date.now() - 10_000).toISOString() }
        })
    });
    expect(res.status).toBe(410);
  });

  it("returns 409 when invite was already used", async () => {
    const req = new Request("http://localhost/api/families/invite/accept", {
      method: "POST",
      headers: { authorization: "Bearer valid" },
      body: JSON.stringify({ familyId: "fam_1", code: "ABCD1234" })
    });
    const res = await handleAcceptInvite(req, {
      verifyToken: async () => ({ uid: "u2", email: "u2@test.com", name: "User 2" }),
      getAdmin: () => buildMockAdmin({ invite: { usedBy: "u9" } })
    });
    expect(res.status).toBe(409);
  });

  it("returns 200 and joins family on valid invite (updating user familyIds)", async () => {
    const mockAdmin = buildMockAdmin({});
    const req = new Request("http://localhost/api/families/invite/accept", {
      method: "POST",
      headers: { authorization: "Bearer valid" },
      body: JSON.stringify({ familyId: "fam_1", code: "ABCD1234" })
    });
    const res = await handleAcceptInvite(req, {
      verifyToken: async () => ({ uid: "u2", email: "u2@test.com", name: "User 2" }),
      getAdmin: () => mockAdmin
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.role).toBe("editor");
    expect(json.familyId).toBe("fam_1");
  });
});
