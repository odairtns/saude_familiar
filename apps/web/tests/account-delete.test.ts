import { describe, expect, it, vi } from "vitest";
import { handleDeleteAccount } from "../src/lib/api/account-delete";

function buildMockAdmin(families: Array<{ id: string; memberIds: string[]; members: Record<string, { role: string }> }>) {
  const deleteUser = vi.fn().mockResolvedValue(undefined);
  const userDelete = vi.fn().mockResolvedValue(undefined);
  const famDelete = vi.fn().mockResolvedValue(undefined);
  const famUpdate = vi.fn().mockResolvedValue(undefined);
  const batchDelete = vi.fn();
  const batchCommit = vi.fn().mockResolvedValue(undefined);

  return {
    spies: { deleteUser, userDelete, famDelete, famUpdate, batchDelete, batchCommit },
    admin: {
      app: {} as never,
      auth: { deleteUser } as never,
      db: {
        batch: () => ({ delete: batchDelete, commit: batchCommit }),
        collection: (name: string) => {
          if (name === "users") {
            return {
              doc: () => ({ delete: userDelete })
            };
          }
          return {
            where: () => ({
              get: async () => ({
                docs: families.map((f) => ({
                  id: f.id,
                  data: () => f,
                  ref: {
                    delete: famDelete,
                    update: famUpdate,
                    collection: () => ({
                      get: async () => ({ docs: [] })
                    })
                  }
                }))
              })
            })
          };
        }
      } as never
    }
  };
}

describe("POST /api/account/delete", () => {
  it("returns 401 when bearer token is missing or invalid", async () => {
    const req = new Request("http://localhost/api/account/delete", {
      method: "POST",
      body: JSON.stringify({ confirmation: "EXCLUIR" })
    });
    const res = await handleDeleteAccount(req, {
      verifyToken: async () => null,
      getAdmin: () => buildMockAdmin([]).admin
    });
    expect(res.status).toBe(401);
  });

  it("returns 400 when confirmation keyword is invalid", async () => {
    const req = new Request("http://localhost/api/account/delete", {
      method: "POST",
      headers: { authorization: "Bearer valid" },
      body: JSON.stringify({ confirmation: "APAGAR" })
    });
    const res = await handleDeleteAccount(req, {
      verifyToken: async () => ({ uid: "u1", email: "u1@test.com", name: "User 1" }),
      getAdmin: () => buildMockAdmin([]).admin
    });
    expect(res.status).toBe(400);
  });

  it("deletes solo families, leaves shared families promoting next admin, and deletes auth user", async () => {
    const mock = buildMockAdmin([
      {
        id: "fam_solo",
        memberIds: ["u1"],
        members: { u1: { role: "admin" } }
      },
      {
        id: "fam_shared",
        memberIds: ["u1", "u2"],
        members: { u1: { role: "admin" }, u2: { role: "editor" } }
      }
    ]);
    const req = new Request("http://localhost/api/account/delete", {
      method: "POST",
      headers: { authorization: "Bearer valid" },
      body: JSON.stringify({ confirmation: "EXCLUIR" })
    });
    const res = await handleDeleteAccount(req, {
      verifyToken: async () => ({ uid: "u1", email: "u1@test.com", name: "User 1" }),
      getAdmin: () => mock.admin
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.deleted).toBe(true);
    expect(json.removedFamilies).toEqual(["fam_solo"]);
    expect(json.leftFamilies).toEqual(["fam_shared"]);
    expect(mock.spies.famDelete).toHaveBeenCalledTimes(1);
    expect(mock.spies.famUpdate).toHaveBeenCalledTimes(1);
    expect(mock.spies.deleteUser).toHaveBeenCalledWith("u1");
  });
});
