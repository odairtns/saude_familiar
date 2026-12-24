import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import {
  ALLOWED_DOCUMENT_MIME_TYPES,
  MAX_DOCUMENT_SIZE_BYTES,
  computeIsOutOfRange,
  normalizeBiomarkerName,
  type ExamExtractionResponse
} from "@saude-familiar/core";
import { verifyBearerToken } from "@/lib/firebase-admin";

export interface ExamExtractDeps {
  verifyToken: typeof verifyBearerToken;
  extractWithAi: (params: {
    base64Data: string;
    mimeType: string;
    fileName: string;
  }) => Promise<{
    examDate?: string | null;
    suggestedTitle?: string;
    suggestedCategory?: "lab" | "imaging" | "clinical_report";
    suggestedExamTypeCode?: string;
    suggestedLabName?: string | null;
    summary?: string;
    biomarkers?: Array<{
      rawName: string;
      valueNumeric?: number | null;
      valueText?: string;
      unit?: string;
      refMin?: number | null;
      refMax?: number | null;
      confidence?: "high" | "medium" | "low";
    }>;
  }>;
}

async function defaultExtractWithGemini(params: {
  base64Data: string;
  mimeType: string;
  fileName: string;
}) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("AI_UNAVAILABLE");
  }
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const ai = new GoogleGenAI({ apiKey });

  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        role: "user",
        parts: [
          {
            inlineData: {
              mimeType: params.mimeType,
              data: params.base64Data
            }
          },
          {
            text:
              "Extraia os dados estruturados deste exame ou laudo médico em português do Brasil. " +
              "NÃO faça diagnóstico médico nem recomendações clínicas. Apenas transcreva data da coleta (YYYY-MM-DD), " +
              "nome do laboratório, título objetivo, categoria (lab, imaging ou clinical_report), e lista de biomarcadores " +
              "com nome original, valor numérico (quando existir), valor textual, unidade, limite mínimo e máximo de referência."
          }
        ]
      }
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          examDate: { type: Type.STRING, nullable: true },
          suggestedTitle: { type: Type.STRING },
          suggestedCategory: { type: Type.STRING },
          suggestedExamTypeCode: { type: Type.STRING },
          suggestedLabName: { type: Type.STRING, nullable: true },
          summary: { type: Type.STRING },
          biomarkers: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                rawName: { type: Type.STRING },
                valueNumeric: { type: Type.NUMBER, nullable: true },
                valueText: { type: Type.STRING },
                unit: { type: Type.STRING },
                refMin: { type: Type.NUMBER, nullable: true },
                refMax: { type: Type.NUMBER, nullable: true },
                confidence: { type: Type.STRING }
              },
              required: ["rawName"]
            }
          }
        }
      }
    }
  });

  const text = response.text;
  if (!text) {
    throw new Error("UNREADABLE_DOCUMENT");
  }
  return JSON.parse(text);
}

export async function handleExamExtract(
  request: Request,
  deps: ExamExtractDeps = {
    verifyToken: verifyBearerToken,
    extractWithAi: defaultExtractWithGemini
  }
): Promise<Response> {
  const actor = await deps.verifyToken(request.headers.get("authorization"));
  if (!actor) {
    return NextResponse.json({ error: "Autenticação obrigatória." }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Envie os dados via multipart/form-data." }, { status: 400 });
  }

  const consent = formData.get("privacyConsent");
  if (consent !== "true") {
    return NextResponse.json(
      { error: "Confirmação explícita de privacidade obrigatória antes da extração assistida." },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!file || !(file instanceof Blob)) {
    return NextResponse.json({ error: "Arquivo de exame não enviado." }, { status: 400 });
  }

  if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
    return NextResponse.json(
      { error: "O arquivo excede o limite máximo de 10 MB." },
      { status: 413 }
    );
  }

  if (!(ALLOWED_DOCUMENT_MIME_TYPES as readonly string[]).includes(file.type)) {
    return NextResponse.json(
      { error: "Formato não suportado. Envie PDF, JPG, PNG ou WebP." },
      { status: 400 }
    );
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const base64Data = buffer.toString("base64");
    const fileName = "name" in file && typeof file.name === "string" ? file.name : "exame.pdf";

    const raw = await deps.extractWithAi({
      base64Data,
      mimeType: file.type,
      fileName
    });

    const biomarkers = (raw.biomarkers ?? []).map((item) => {
      const normalized = normalizeBiomarkerName(item.rawName);
      const valueNumeric =
        typeof item.valueNumeric === "number" && !Number.isNaN(item.valueNumeric)
          ? item.valueNumeric
          : null;
      const refMin =
        typeof item.refMin === "number" && !Number.isNaN(item.refMin) ? item.refMin : null;
      const refMax =
        typeof item.refMax === "number" && !Number.isNaN(item.refMax) ? item.refMax : null;
      return {
        rawName: item.rawName,
        biomarkerCode: normalized.biomarkerCode,
        biomarkerStandardName: normalized.biomarkerStandardName,
        valueNumeric,
        valueText: item.valueText ?? (valueNumeric !== null ? String(valueNumeric) : ""),
        unit: item.unit || normalized.defaultUnit || "",
        refMin,
        refMax,
        isOutOfRange: computeIsOutOfRange(valueNumeric, refMin, refMax),
        confidence: item.confidence ?? "medium"
      };
    });

    const payload: ExamExtractionResponse = {
      examDate: raw.examDate ?? null,
      suggestedTitle: raw.suggestedTitle || fileName.replace(/\.[^.]+$/, ""),
      suggestedCategory:
        raw.suggestedCategory === "imaging" || raw.suggestedCategory === "clinical_report"
          ? raw.suggestedCategory
          : "lab",
      suggestedExamTypeCode: raw.suggestedExamTypeCode || "OUTRO",
      suggestedLabName: raw.suggestedLabName ?? null,
      summary: raw.summary || "",
      warnings:
        biomarkers.length === 0
          ? ["Nenhum biomarcador numérico foi identificado automaticamente. Complete manualmente."]
          : [],
      biomarkers
    };

    return NextResponse.json(payload);
  } catch (err) {
    const code =
      err instanceof Error && err.message === "AI_UNAVAILABLE"
        ? "AI_UNAVAILABLE"
        : "UNREADABLE_DOCUMENT";
    const status = code === "AI_UNAVAILABLE" ? 503 : 422;
    return NextResponse.json(
      {
        error:
          code === "AI_UNAVAILABLE"
            ? "Serviço de extração via IA indisponível no momento. Continue com o preenchimento manual."
            : "Não foi possível ler o documento (arquivo ilegível ou protegido por senha). Continue manualmente.",
        code,
        fallbackToManual: true
      },
      { status }
    );
  }
}
