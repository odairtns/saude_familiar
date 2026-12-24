import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import {
  ALLOWED_DOCUMENT_MIME_TYPES,
  MAX_DOCUMENT_SIZE_BYTES,
  type VaccineExtractionResponse
} from "@saude-familiar/core";
import { verifyBearerToken } from "@/lib/firebase-admin";

export interface VaccineExtractDeps {
  verifyToken: typeof verifyBearerToken;
  extractWithAi: (params: {
    base64Data: string;
    mimeType: string;
  }) => Promise<{
    vaccines?: Array<{
      name?: string;
      dose?: string;
      appliedDate?: string;
      nextDoseDate?: string;
      lot?: string;
      manufacturer?: string;
      location?: string;
      notes?: string;
    }>;
  }>;
}

async function defaultExtractVaccinesWithGemini(params: {
  base64Data: string;
  mimeType: string;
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
              "Extraia todas as vacinas visíveis nesta foto ou PDF de carteirinha de vacinação em português do Brasil. " +
              "NÃO faça recomendações médicas. Apenas transcreva cada registro com nome da vacina, dose, data de aplicação (YYYY-MM-DD se legível), " +
              "próxima dose (YYYY-MM-DD se constar), lote, fabricante, unidade/local e observações."
          }
        ]
      }
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          vaccines: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                dose: { type: Type.STRING },
                appliedDate: { type: Type.STRING },
                nextDoseDate: { type: Type.STRING },
                lot: { type: Type.STRING },
                manufacturer: { type: Type.STRING },
                location: { type: Type.STRING },
                notes: { type: Type.STRING }
              },
              required: ["name"]
            }
          }
        }
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("UNREADABLE_DOCUMENT");
  return JSON.parse(text);
}

export async function handleVaccineExtract(
  request: Request,
  deps: VaccineExtractDeps = {
    verifyToken: verifyBearerToken,
    extractWithAi: defaultExtractVaccinesWithGemini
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

  if (formData.get("privacyConsent") !== "true") {
    return NextResponse.json(
      { error: "Confirmação explícita de privacidade obrigatória antes da importação." },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!file || !(file instanceof Blob)) {
    return NextResponse.json({ error: "Imagem ou PDF da carteirinha não enviado." }, { status: 400 });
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
    const raw = await deps.extractWithAi({
      base64Data: buffer.toString("base64"),
      mimeType: file.type
    });

    const vaccines = (raw.vaccines ?? [])
      .filter((v) => v.name && v.name.trim())
      .map((v) => ({
        name: v.name!.trim(),
        dose: v.dose?.trim() || "Dose única",
        appliedDate: v.appliedDate?.trim() || "",
        nextDoseDate: v.nextDoseDate?.trim() || "",
        lot: v.lot?.trim() || "",
        manufacturer: v.manufacturer?.trim() || "",
        location: v.location?.trim() || "",
        notes: v.notes?.trim() || ""
      }));

    const payload: VaccineExtractionResponse = {
      warnings:
        vaccines.length === 0
          ? ["Nenhuma vacina foi identificada automaticamente. Cadastre manualmente."]
          : [],
      vaccines
    };
    return NextResponse.json(payload);
  } catch (err) {
    const code =
      err instanceof Error && err.message === "AI_UNAVAILABLE"
        ? "AI_UNAVAILABLE"
        : "UNREADABLE_DOCUMENT";
    return NextResponse.json(
      {
        error:
          code === "AI_UNAVAILABLE"
            ? "Extração via IA indisponível no momento. Cadastre as vacinas manualmente."
            : "Não foi possível ler a imagem da carteirinha. Cadastre manualmente.",
        code,
        fallbackToManual: true
      },
      { status: code === "AI_UNAVAILABLE" ? 503 : 422 }
    );
  }
}
