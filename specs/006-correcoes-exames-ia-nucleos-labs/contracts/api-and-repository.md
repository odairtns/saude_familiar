# Contracts — API, Repository & Security Rules (Feature 006)

**Feature**: `006-correcoes-exames-ia-nucleos-labs`  
**Date**: 2026-12-28

---

## 1. HTTP API Contract: `POST /api/exams/extract`

- **Runtime Config**: `export const maxDuration = 60;` em `apps/web/src/app/api/exams/extract/route.ts`.
- **Auth**: `Authorization: Bearer <Firebase ID Token>` obrigatório (`401` se ausente/inválido).
- **Multipart Fields**: `file` (PDF/JPG/PNG/WebP <= 10 MB), `privacyConsent === "true"`.
- **Gemini Configuration**:
  - Fallback ordenado de modelos: `[process.env.GEMINI_MODEL, "gemini-2.5-flash", "gemini-2.0-flash"]` (deduplicado).
  - `maxOutputTokens: 8192`, `temperature: 0.1`, `responseMimeType: "application/json"`.
  - Suporte explícito no prompt a:
    - **Laudo Evolutivo**: múltiplas colunas de data (`DD/MM/AAAA`), gerando um item por `(biomarcador, data)` com `measuredAt: "YYYY-MM-DD"`, resolvendo `Vide Intervalo de Referência X Abaixo` a partir das tabelas de referência nas páginas seguintes.
    - **Laudo Completo**: coleta principal + laboratório + solicitante, aplicando faixa de referência compatível com a idade do paciente no cabeçalho e evitando duplicar tabelas de histórico embutidas quando o usuário envia um laudo único (ou marcando corretamente as datas quando extraídas).
    - Números em PT-BR: vírgula decimal (`5,71` → `5.71`), ponto de milhar (`298.000` → `298000`), valores não numéricos (`Inferior a 1,3` → `valueNumeric: null`, `valueText: "Inferior a 1,3"`).
- **Success Response (`200 OK`)**: `ExamExtractionResponse` com `documentKind`, `suggestedProfessionalName` e `biomarkers[].measuredAt`.
- **Error Responses (Classificação Honesta)**:
  - `503` (`AI_UNAVAILABLE`): `GEMINI_API_KEY` ausente ou serviço indisponível.
  - `429` (`AI_QUOTA_EXCEEDED`): cota/rate-limit da Gemini API atingido.
  - `504` (`AI_TIMEOUT`): tempo limite excedido no processamento.
  - `502` (`AI_PARSE_ERROR`): resposta da IA incompleta ou JSON inválido após sanitização de cercas markdown.
  - `422` (`UNREADABLE_DOCUMENT`): arquivo realmente ilegível, corrompido ou protegido por senha.
  - Todas as falhas registram `console.error("[exam-extract]", ...)` no servidor sem vazar dados clínicos sensíveis.

---

## 2. Repository Contract Extensions (`packages/core/src/repositories/types.ts`)

```ts
// Preferência de núcleo familiar padrão do usuário
getDefaultFamilyId(uid: string): Promise<string | null>;
setDefaultFamilyId(uid: string, familyId: string): Promise<void>;
```

- **`listLabs(familyId: string): Promise<Lab[]>`**:
  - Passa a retornar laboratórios da coleção global (`globalLabs`) mesclados com eventuais laboratórios legados de `families/{familyId}/labs`, deduplicados por ID/nome.
- **`saveLab(familyId: string, input: LabInput, actorUid: string): Promise<Lab>`**:
  - Salva na coleção global (`globalLabs/{id}`) com `scope: "global"` e `createdBy: actorUid`.
- **`deleteLab(familyId: string, id: string, actorUid: string): Promise<void>`**:
  - Remove de `globalLabs/{id}` (e de `families/{familyId}/labs/{id}` se legado).

---

## 3. Firestore Security Rules (`firebase/firestore.rules`)

Adicionar regra para o catálogo global de laboratórios (metadados não clínicos):

```firestore
match /globalLabs/{labId} {
  allow read: if isSignedIn();
  allow create: if isSignedIn();
  allow update: if isSignedIn();
  allow delete: if isSignedIn()
    && (!('createdBy' in resource.data) || resource.data.createdBy == request.auth.uid);
}
```
