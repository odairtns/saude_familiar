import type { ExamExtractionResponse, VaccineExtractionResponse } from "@saude-familiar/core";

export function getApiBaseUrl(): string {
  return (process.env.EXPO_PUBLIC_API_BASE_URL || "").replace(/\/$/, "");
}

export interface MobilePickedFile {
  uri: string;
  name: string;
  mimeType: string;
  size?: number;
}

export async function extractExamViaApi(params: {
  file: MobilePickedFile;
  idToken: string;
}): Promise<ExamExtractionResponse> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new Error(
      "EXPO_PUBLIC_API_BASE_URL não configurado. Preencha manualmente ou configure a URL da plataforma Web."
    );
  }
  const form = new FormData();
  form.append("privacyConsent", "true");
  form.append("file", {
    uri: params.file.uri,
    name: params.file.name,
    type: params.file.mimeType
  } as unknown as Blob);

  const res = await fetch(`${baseUrl}/api/exams/extract`, {
    method: "POST",
    headers: { Authorization: `Bearer ${params.idToken}` },
    body: form
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Não foi possível extrair os biomarcadores automaticamente.");
  }
  return data as ExamExtractionResponse;
}

export async function extractVaccinesViaApi(params: {
  file: MobilePickedFile;
  idToken: string;
}): Promise<VaccineExtractionResponse> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new Error(
      "EXPO_PUBLIC_API_BASE_URL não configurado. Cadastre manualmente ou configure a URL da plataforma Web."
    );
  }
  const form = new FormData();
  form.append("privacyConsent", "true");
  form.append("file", {
    uri: params.file.uri,
    name: params.file.name,
    type: params.file.mimeType
  } as unknown as Blob);

  const res = await fetch(`${baseUrl}/api/vaccines/extract`, {
    method: "POST",
    headers: { Authorization: `Bearer ${params.idToken}` },
    body: form
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Não foi possível ler a carteirinha automaticamente.");
  }
  return data as VaccineExtractionResponse;
}

export async function acceptInviteViaApi(params: {
  familyId: string;
  code: string;
  idToken: string;
}): Promise<{ familyId: string; familyName: string; role: string; joinedAt: string }> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new Error("EXPO_PUBLIC_API_BASE_URL não configurado.");
  }
  const res = await fetch(`${baseUrl}/api/families/invite/accept`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${params.idToken}`
    },
    body: JSON.stringify({ familyId: params.familyId, code: params.code })
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Não foi possível aceitar o convite.");
  }
  return data;
}
