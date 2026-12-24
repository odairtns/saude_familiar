import { describe, expect, it } from "vitest";
import { handleVaccineExtract } from "../src/lib/api/vaccine-extract";

const authed = async () => ({ uid: "u1", email: "u1@test.com", name: "User 1" });

function makeReq(opts: { consent?: string; file?: Blob; auth?: string }) {
  const form = new FormData();
  if (opts.consent !== undefined) form.append("privacyConsent", opts.consent);
  if (opts.file) form.append("file", opts.file, "carteirinha.jpg");
  return new Request("http://localhost/api/vaccines/extract", {
    method: "POST",
    headers: opts.auth ? { authorization: opts.auth } : {},
    body: form
  });
}

describe("POST /api/vaccines/extract", () => {
  it("returns 401 when unauthenticated", async () => {
    const res = await handleVaccineExtract(
      makeReq({ consent: "true", file: new Blob(["img"], { type: "image/jpeg" }) }),
      { verifyToken: async () => null, extractWithAi: async () => ({}) }
    );
    expect(res.status).toBe(401);
  });

  it("returns 400 when privacyConsent is missing", async () => {
    const res = await handleVaccineExtract(
      makeReq({ auth: "Bearer ok", file: new Blob(["img"], { type: "image/jpeg" }) }),
      { verifyToken: authed, extractWithAi: async () => ({}) }
    );
    expect(res.status).toBe(400);
  });

  it("returns extracted vaccines list for review", async () => {
    const res = await handleVaccineExtract(
      makeReq({ auth: "Bearer ok", consent: "true", file: new Blob(["img"], { type: "image/jpeg" }) }),
      {
        verifyToken: authed,
        extractWithAi: async () => ({
          vaccines: [
            {
              name: "Pentavalente",
              dose: "1ª dose",
              appliedDate: "2022-07-14",
              lot: "L99",
              manufacturer: "Butantan"
            }
          ]
        })
      }
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.vaccines).toHaveLength(1);
    expect(json.vaccines[0].name).toBe("Pentavalente");
  });
});
