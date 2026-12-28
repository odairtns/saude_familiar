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

export interface RawExtractedBiomarker {
  rawName: string;
  valueNumeric?: number | null;
  valueText?: string;
  unit?: string;
  refMin?: number | null;
  refMax?: number | null;
  measuredAt?: string | null;
  confidence?: "high" | "medium" | "low";
}

export interface RawExamExtractionOutput {
  documentKind?: "laudo_evolutivo" | "laudo_completo" | "outro";
  examDate?: string | null;
  suggestedTitle?: string;
  suggestedCategory?: "lab" | "imaging" | "clinical_report";
  suggestedExamTypeCode?: string;
  suggestedLabName?: string | null;
  suggestedProfessionalName?: string | null;
  summary?: string;
  biomarkers?: RawExtractedBiomarker[];
}

export interface ExamExtractDeps {
  verifyToken: typeof verifyBearerToken;
  extractWithAi: (params: {
    base64Data: string;
    mimeType: string;
    fileName: string;
  }) => Promise<RawExamExtractionOutput>;
}

const EXTRACTION_PROMPT = [
  "Você é um extrator estruturado de laudos laboratoriais e médicos brasileiros (ex.: Delboni, Salomão Zoppi, DASA, Fleury, Sabin, Lavoisier, SUS).",
  "REGRAS OBRIGATÓRIAS:",
  "1. NÃO faça diagnóstico médico, NÃO interprete clinicamente e NÃO dê recomendações terapêuticas.",
  "2. Identifique `documentKind`: use `laudo_evolutivo` quando o PDF apresentar tabela comparativa com múltiplas colunas de datas de coleta (ex.: 20/04/2024, 22/09/2024, 20/07/2025, 08/02/2026); use `laudo_completo` quando for um laudo detalhado de uma coleta principal (mesmo que tenha mini-tabelas de histórico embutidas); ou `outro`.",
  "3. Em `laudo_evolutivo`: extraia CADA célula preenchida (ignore `-` ou vazios) como um item em `biomarkers`, preenchendo `measuredAt` com a data exata daquela coluna no formato YYYY-MM-DD. Remova asteriscos `*` e `**` do nome do biomarcador. Preencha `examDate` com a data de coleta MAIS RECENTE do laudo.",
  "4. Em `laudo_completo`: extraia os resultados da coleta principal (DATA COLETA/RECEBIMENTO) com `measuredAt` igual à data da coleta principal (YYYY-MM-DD). Se houver mini-tabelas de histórico embutidas (ex.: 'Histórico TSH'), você PODE incluir as medições anteriores com suas respectivas datas `measuredAt`, evitando duplicar a data principal.",
  "5. Conversão de números brasileiros: converta vírgula decimal para ponto (ex.: `5,71` -> `5.71`) e remova ponto de milhar (ex.: `298.000` -> `298000`, `7.600` -> `7600`). Quando o resultado for qualitativo ou desigualdade (ex.: `Inferior a 1,3`, `Não reagente`), defina `valueNumeric: null` e preserve o texto em `valueText`.",
  "6. Valores de referência: quando o laudo indicar `(Vide Intervalo de Referência X Abaixo)` ou tabela de referência na página seguinte, consulte a tabela correspondente e preencha `refMin` e `refMax` (ex.: `Inferior a 75` -> `refMin: null, refMax: 75`; `Superior a 45` -> `refMin: 45, refMax: null`). Quando houver faixas por idade, use a idade do paciente informada no cabeçalho do laudo.",
  "7. Extraia `suggestedLabName` (ex.: `Delboni / Salomão Zoppi (DASA)`), `suggestedProfessionalName` (campo Solicitante, se houver), `suggestedTitle` objetivo e `summary` factual curto sem interpretação clínica."
].join("\n");

export function parseGeminiJsonResponse(rawText: string): RawExamExtractionOutput {
  const trimmed = rawText.trim();
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(unfenced) as RawExamExtractionOutput;
  } catch {
    const start = unfenced.indexOf("{");
    const end = unfenced.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(unfenced.slice(start, end + 1)) as RawExamExtractionOutput;
    }
    throw new Error("AI_PARSE_ERROR");
  }
}

function normalizeIsoDate(value?: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return trimmed.slice(0, 10);
  const br = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (br) return `${br[3]}-${br[2]}-${br[1]}`;
  return null;
}

function classifyGeminiError(err: unknown): {
  code: string;
  status: number;
  message: string;
} {
  const rawMsg = err instanceof Error ? err.message : String(err ?? "");
  const lower = rawMsg.toLowerCase();

  if (rawMsg === "AI_UNAVAILABLE" || lower.includes("api key") || lower.includes("api_key")) {
    return {
      code: "AI_UNAVAILABLE",
      status: 503,
      message:
        "Serviço de extração via IA indisponível no momento. Continue com o preenchimento manual."
    };
  }
  if (
    lower.includes("429") ||
    lower.includes("quota") ||
    lower.includes("resource_exhausted") ||
    lower.includes("rate limit")
  ) {
    return {
      code: "AI_QUOTA_EXCEEDED",
      status: 429,
      message:
        "Limite temporário da API gratuita de IA atingido. Aguarde alguns instantes e tente novamente, ou preencha manualmente."
    };
  }
  if (lower.includes("timeout") || lower.includes("deadline") || lower.includes("aborted")) {
    return {
      code: "AI_TIMEOUT",
      status: 504,
      message:
        "A leitura do PDF demorou mais que o tempo limite. Tente novamente ou preencha manualmente."
    };
  }
  if (rawMsg === "AI_PARSE_ERROR" || err instanceof SyntaxError) {
    return {
      code: "AI_PARSE_ERROR",
      status: 502,
      message:
        "A IA leu o documento, mas retornou uma resposta incompleta. Tente novamente ou preencha manualmente."
    };
  }
  if (
    lower.includes("password") ||
    lower.includes("encrypted") ||
    lower.includes("corrupt") ||
    lower.includes("invalid_argument") ||
    rawMsg === "UNREADABLE_DOCUMENT"
  ) {
    return {
      code: "UNREADABLE_DOCUMENT",
      status: 422,
      message:
        "Não foi possível ler o documento (arquivo ilegível, corrompido ou protegido por senha). Continue manualmente."
    };
  }
  return {
    code: "AI_EXTRACTION_FAILED",
    status: 502,
    message:
      "Não foi possível concluir a leitura automática agora. Tente novamente em instantes ou preencha manualmente."
  };
}

async function defaultExtractWithGemini(params: {
  base64Data: string;
  mimeType: string;
  fileName: string;
}): Promise<RawExamExtractionOutput> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("AI_UNAVAILABLE");
  }

  const candidateModels = Array.from(
    new Set(
      [process.env.GEMINI_MODEL?.trim(), "gemini-2.5-flash", "gemini-2.0-flash"].filter(
        (m): m is string => Boolean(m)
      )
    )
  );
  const ai = new GoogleGenAI({ apiKey });

  let lastError: unknown;
  for (const model of candidateModels) {
    try {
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
              { text: EXTRACTION_PROMPT }
            ]
          }
        ],
        config: {
          temperature: 0.1,
          maxOutputTokens: 8192,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              documentKind: { type: Type.STRING },
              examDate: { type: Type.STRING, nullable: true },
              suggestedTitle: { type: Type.STRING },
              suggestedCategory: { type: Type.STRING },
              suggestedExamTypeCode: { type: Type.STRING },
              suggestedLabName: { type: Type.STRING, nullable: true },
              suggestedProfessionalName: { type: Type.STRING, nullable: true },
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
                    measuredAt: { type: Type.STRING, nullable: true },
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
      return parseGeminiJsonResponse(text);
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
      const isModelNotFound =
        msg.includes("404") ||
        msg.includes("not found") ||
        msg.includes("is not supported") ||
        msg.includes("deprecated");
      console.error(`[exam-extract] Gemini model "${model}" failed:`, err);
      if (!isModelNotFound) {
        throw err;
      }
    }
  }

  throw lastError ?? new Error("AI_UNAVAILABLE");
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

    const normalizedExamDate = normalizeIsoDate(raw.examDate);

    const biomarkers = (raw.biomarkers ?? []).map((item) => {
      const cleanRawName = item.rawName.replace(/\s*\*+\s*$/g, "").replace(/^-\s*/, "").trim();
      const normalized = normalizeBiomarkerName(cleanRawName || item.rawName);
      const valueNumeric =
        typeof item.valueNumeric === "number" && !Number.isNaN(item.valueNumeric)
          ? item.valueNumeric
          : null;
      const refMin =
        typeof item.refMin === "number" && !Number.isNaN(item.refMin) ? item.refMin : null;
      const refMax =
        typeof item.refMax === "number" && !Number.isNaN(item.refMax) ? item.refMax : null;
      const measuredAt = normalizeIsoDate(item.measuredAt) ?? normalizedExamDate;
      return {
        rawName: cleanRawName || item.rawName,
        biomarkerCode: normalized.biomarkerCode,
        biomarkerStandardName: normalized.biomarkerStandardName,
        valueNumeric,
        valueText: item.valueText ?? (valueNumeric !== null ? String(valueNumeric) : ""),
        unit: item.unit || normalized.defaultUnit || "",
        refMin,
        refMax,
        isOutOfRange: computeIsOutOfRange(valueNumeric, refMin, refMax),
        measuredAt,
        confidence: item.confidence ?? "medium"
      };
    });

    const inferredLatestDate =
      normalizedExamDate ??
      biomarkers
        .map((b) => b.measuredAt)
        .filter((d): d is string => Boolean(d))
        .sort()
        .pop() ??
      null;

    const distinctDates = new Set(
      biomarkers.map((b) => b.measuredAt).filter((d): d is string => Boolean(d))
    );
    const documentKind: ExamExtractionResponse["documentKind"] =
      raw.documentKind === "laudo_evolutivo" || distinctDates.size > 1
        ? "laudo_evolutivo"
        : raw.documentKind === "laudo_completo"
          ? "laudo_completo"
          : "outro";

    const warnings: string[] = [];
    if (biomarkers.length === 0) {
      warnings.push(
        "Nenhum biomarcador numérico foi identificado automaticamente. Complete manualmente."
      );
    } else if (documentKind === "laudo_evolutivo") {
      warnings.push(
        `Laudo evolutivo detectado com ${distinctDates.size} data(s) de coleta (${biomarkers.length} medições). Confira as datas de cada linha antes de salvar.`
      );
    }

    const payload: ExamExtractionResponse = {
      documentKind,
      examDate: inferredLatestDate,
      suggestedTitle: raw.suggestedTitle || fileName.replace(/\.[^.]+$/, ""),
      suggestedCategory:
        raw.suggestedCategory === "imaging" || raw.suggestedCategory === "clinical_report"
          ? raw.suggestedCategory
          : "lab",
      suggestedExamTypeCode: raw.suggestedExamTypeCode || "PAINEL_MULTIPLO",
      suggestedLabName: raw.suggestedLabName ?? null,
      suggestedProfessionalName: raw.suggestedProfessionalName ?? null,
      summary: raw.summary || "",
      warnings,
      biomarkers
    };

    return NextResponse.json(payload);
  } catch (err) {
    console.error("[exam-extract] Failed to extract exam:", err);
    const classified = classifyGeminiError(err);
    return NextResponse.json(
      {
        error: classified.message,
        code: classified.code,
        fallbackToManual: true
      },
      { status: classified.status }
    );
  }
}
