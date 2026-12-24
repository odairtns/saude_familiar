# Mobile Integration & UI Contracts: Fase 2 — Aplicativo Móvel Android Integrado

**Feature**: `002-fase-2-app-android` | **Date**: 2026-12-24

## 1. Reuso das APIs Seguras da Fase 1

O aplicativo Android chama as mesmas 3 rotas HTTP hospedadas pelo `apps/web` (configuradas via `EXPO_PUBLIC_API_BASE_URL`), enviando o Firebase ID Token no cabeçalho `Authorization: Bearer <token>`:

1. **`POST {API_BASE_URL}/api/exams/extract`** — Envio de PDF ou foto de exame (câmera/galeria) com `privacyConsent="true"`; retorno idêntico ao contrato em [`specs/001-fase-1-plataforma-web/contracts/api-contracts.md §1`](../001-fase-1-plataforma-web/contracts/api-contracts.md).
2. **`POST {API_BASE_URL}/api/vaccines/extract`** — Envio de foto/PDF da carteirinha de vacinação com `privacyConsent="true"`; retorno idêntico ao contrato em [`specs/001-fase-1-plataforma-web/contracts/api-contracts.md §1b`](../001-fase-1-plataforma-web/contracts/api-contracts.md).
3. **`POST {API_BASE_URL}/api/families/invite/accept`** — Aceite de convite familiar por código/ID do núcleo; retorno idêntico ao contrato em [`specs/001-fase-1-plataforma-web/contracts/api-contracts.md §2`](../001-fase-1-plataforma-web/contracts/api-contracts.md).

**Regra de Fallback Offline/Demo:**
- Em Modo Demonstração, o app executa simuladores locais com aviso explícito (sem depender de `EXPO_PUBLIC_API_BASE_URL`).
- Sem conexão de rede, o app bloqueia o envio à IA com mensagem orientativa e mantém o fluxo 100% manual acessível.

---

## 2. Contrato do Selo e Painel de Sincronização (`FR-002a`)

```ts
export type SyncBadgeStatus = "synced" | "syncing" | "offline" | "demo";

export interface SyncStatusSummary {
  status: SyncBadgeStatus;
  label: string; // "Sincronizado" | "Sincronizando..." | "Offline" | "Modo Demo"
  lastSyncedAt: string | null;
  pendingWritesCount: number;
  lastError: string | null;
  triggerSync: () => Promise<void>;
}
```

- Exibido no cabeçalho global de todas as telas autenticadas/demo.
- Ao tocar no selo, abre modal/bottom-sheet com: estado atual, data/hora da última sincronização, quantidade de alterações pendentes e botão **"Sincronizar agora"**.

---

## 3. Contrato de Geração do Dossiê Clínico Mobile (`FR-011`)

- Função pura `buildDossierHtml(data: DossierPdfData): string` em `apps/mobile/src/lib/dossier-html.ts` (testável via Vitest em Node!).
- Inclui obrigatoriamente: identificação, alergias, condições crônicas, bloco gestacional/perinatal **somente quando `profile.showPerinatalInSummary === true`**, medicações ativas (com `reason` discreto), exames recentes e biomarcadores, vacinas, cirurgias/internações, **Histórico Familiar agrupado por parentesco**, últimas consultas e o aviso não-diagnóstico (`NON_DIAGNOSTIC_DISCLAIMER`).
- Convertido em arquivo `.pdf` via `expo-print` (`Print.printToFileAsync`) e compartilhado via `expo-sharing` (`Sharing.shareAsync`).
