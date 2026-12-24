import { describe, expect, it } from "vitest";
import { handleExamExtract } from "../src/lib/api/exam-extract";

const authed = async () => ({ uid: "u1", email: "u1@test.com", name: "User 1" });

function makeFormRequest(fields: { consent?: string; file?: Blob; auth?: string }) {
  const form = new FormData();
  if (fields.consent !== undefined) form.append("privacyConsent", fields.consent);
  if (fields.file) form.append("file", fields.file, "exame.pdf");
  return new Request("http://localhost/api/exams/extract", {
    method: "POST",
    headers: fields.auth ? { authorization: fields.auth } : {},
    body: form
  });
}

describe("POST /api/exams/extract", () => {
  it("returns 401 when unauthenticated", async () => {
    const req = makeFormRequest({
      consent: "true",
      file: new Blob(["pdf"], { type: "application/pdf" })
    });
    const res = await handleExamExtract(req, {
      verifyToken: async () => null,
      extractWithAi: async () => ({})
    });
    expect(res.status).toBe(401);
  });

  it("returns 400 when privacyConsent is missing", async () => {
    const req = makeFormRequest({
      auth: "Bearer ok",
      file: new Blob(["pdf"], { type: "application/pdf" })
    });
    const res = await handleExamExtract(req, {
      verifyToken: authed,
      extractWithAi: async () => ({})
    });
    expect(res.status).toBe(400);
  });

  it("returns 400 for unsupported MIME type", async () => {
    const req = makeFormRequest({
      auth: "Bearer ok",
      consent: "true",
      file: new Blob(["hello"], { type: "text/plain" })
    });
    const res = await handleExamExtract(req, {
      verifyToken: authed,
      extractWithAi: async () => ({})
    });
    expect(res.status).toBe(400);
  });

  it("returns 422 with fallbackToManual when document is unreadable", async () => {
    const req = makeFormRequest({
      auth: "Bearer ok",
      consent: "true",
      file: new Blob(["corrupt"], { type: "application/pdf" })
    });
    const res = await handleExamExtract(req, {
      verifyToken: authed,
      extractWithAi: async () => {
        throw new Error("UNREADABLE_DOCUMENT");
      }
    });
    expect(res.status).toBe(422);
    const json = await res.json();
    expect(json.fallbackToManual).toBe(true);
  });

  it("normalizes extracted biomarkers and computes isOutOfRange", async () => {
    const req = makeFormRequest({
      auth: "Bearer ok",
      consent: "true",
      file: new Blob(["%PDF-1.4"], { type: "application/pdf" })
    });
    const res = await handleExamExtract(req, {
      verifyToken: authed,
      extractWithAi: async () => ({
        examDate: "2026-10-15",
        suggestedTitle: "Tireoide",
        suggestedCategory: "lab",
        suggestedLabName: "Fleury",
        biomarkers: [
          {
            rawName: "TSH Ultra-sensível",
            valueNumeric: 6.1,
            unit: "µUI/mL",
            refMin: 0.4,
            refMax: 4.5,
            confidence: "high"
          }
        ]
      })
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.biomarkers[0].biomarkerCode).toBe("TSH");
    expect(json.biomarkers[0].isOutOfRange).toBe(true);
  });
});
