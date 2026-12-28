import { describe, expect, it } from "vitest";
import { handleExamExtract, parseGeminiJsonResponse } from "../src/lib/api/exam-extract";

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
    expect(json.code).toBe("UNREADABLE_DOCUMENT");
  });

  it("classifies Gemini quota (429) and parse errors (502) honestly instead of UNREADABLE_DOCUMENT", async () => {
    const req429 = makeFormRequest({
      auth: "Bearer ok",
      consent: "true",
      file: new Blob(["%PDF-1.4"], { type: "application/pdf" })
    });
    const res429 = await handleExamExtract(req429, {
      verifyToken: authed,
      extractWithAi: async () => {
        throw new Error("429 RESOURCE_EXHAUSTED quota exceeded");
      }
    });
    expect(res429.status).toBe(429);
    expect((await res429.json()).code).toBe("AI_QUOTA_EXCEEDED");

    const req502 = makeFormRequest({
      auth: "Bearer ok",
      consent: "true",
      file: new Blob(["%PDF-1.4"], { type: "application/pdf" })
    });
    const res502 = await handleExamExtract(req502, {
      verifyToken: authed,
      extractWithAi: async () => {
        throw new Error("AI_PARSE_ERROR");
      }
    });
    expect(res502.status).toBe(502);
    expect((await res502.json()).code).toBe("AI_PARSE_ERROR");
  });

  it("parses JSON wrapped in markdown code fences", () => {
    const parsed = parseGeminiJsonResponse('```json\n{"examDate":"2026-08-29","biomarkers":[]}\n```');
    expect(parsed.examDate).toBe("2026-08-29");
  });

  it("extracts multi-date Laudo Evolutivo preserving individual measuredAt dates", async () => {
    const req = makeFormRequest({
      auth: "Bearer ok",
      consent: "true",
      file: new Blob(["%PDF-1.4"], { type: "application/pdf" })
    });
    const res = await handleExamExtract(req, {
      verifyToken: authed,
      extractWithAi: async () => ({
        documentKind: "laudo_evolutivo",
        examDate: "2026-08-29",
        suggestedTitle: "Laudo Evolutivo — Perfil Lipídico e Tireoide",
        suggestedCategory: "lab",
        suggestedLabName: "Delboni / Salomão Zoppi (DASA)",
        biomarkers: [
          {
            rawName: "Hormônio Tireoestimulante Ultrassensível (TSH) **",
            valueNumeric: 5.4,
            valueText: "5,40",
            unit: "µUI/mL",
            refMin: 0.67,
            refMax: 4.16,
            measuredAt: "2026-02-08",
            confidence: "high"
          },
          {
            rawName: "Hormônio Tireoestimulante Ultrassensível (TSH) **",
            valueNumeric: 6.71,
            valueText: "6,71",
            unit: "µUI/mL",
            refMin: 0.67,
            refMax: 4.16,
            measuredAt: "2026-08-29",
            confidence: "high"
          },
          {
            rawName: "Anti-tireoglobulina, anticorpos (aTgII)",
            valueNumeric: null,
            valueText: "Inferior a 1,3",
            unit: "UI/mL",
            refMin: null,
            refMax: 4.5,
            measuredAt: "2026-08-29",
            confidence: "high"
          }
        ]
      })
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.documentKind).toBe("laudo_evolutivo");
    expect(json.biomarkers).toHaveLength(3);
    expect(json.biomarkers[0].biomarkerCode).toBe("TSH");
    expect(json.biomarkers[0].measuredAt).toBe("2026-02-08");
    expect(json.biomarkers[0].isOutOfRange).toBe(true);
    expect(json.biomarkers[1].measuredAt).toBe("2026-08-29");
    expect(json.biomarkers[2].valueNumeric).toBeNull();
    expect(json.biomarkers[2].valueText).toBe("Inferior a 1,3");
  });

  it("extracts full multi-page Laudo Completo (Delboni / DASA) with lab and professional", async () => {
    const req = makeFormRequest({
      auth: "Bearer ok",
      consent: "true",
      file: new Blob(["%PDF-1.4"], { type: "application/pdf" })
    });
    const res = await handleExamExtract(req, {
      verifyToken: authed,
      extractWithAi: async () => ({
        documentKind: "laudo_completo",
        examDate: "29/08/2026",
        suggestedTitle: "Perfil Lipídico e Tireoidiano",
        suggestedCategory: "lab",
        suggestedLabName: "Delboni / Salomão Zoppi (DASA)",
        suggestedProfessionalName: "Dr(a) Ana Carolina de Albuquerque Cavalcanti Ferreira Novo",
        biomarkers: [
          {
            rawName: "Tiroxina Livre (T4 Livre)",
            valueNumeric: 1.13,
            unit: "ng/dL",
            refMin: 1.04,
            refMax: 1.64,
            confidence: "high"
          }
        ]
      })
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.examDate).toBe("2026-08-29");
    expect(json.suggestedLabName).toBe("Delboni / Salomão Zoppi (DASA)");
    expect(json.suggestedProfessionalName).toContain("Ana Carolina");
    expect(json.biomarkers[0].isOutOfRange).toBe(false);
  });
});
