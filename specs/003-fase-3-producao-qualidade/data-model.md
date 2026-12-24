# Data Model: Fase 3 — Testes Integrados, Prontidão Operacional e Preparo de Publicação Gratuita

**Feature**: `003-fase-3-producao-qualidade` | **Date**: 2026-12-24

## 1. Entidades Clínicas (Inalteradas)

A Fase 3 **não altera** nenhuma das **14 entidades clínicas** já consolidadas em `packages/core/src/schemas/index.ts`. A suíte de testes integrados valida o ciclo de vida completo dessas entidades (incluindo isolamento multi-família, controle de papéis e exclusão em cascata).

## 2. Estrutura de Diagnóstico de Prontidão (`scripts/readiness-lib.mjs`)

Utilizada internamente pelo verificador `npm run verify:readiness`:

### `ReadinessCheckItem`
- `scope`: `"web_public" | "web_server" | "mobile_public" | "mobile_assets" | "security"`
- `key`: string (nome da variável ou verificação, ex.: `NEXT_PUBLIC_FIREBASE_API_KEY`, `SECRET_LEAK_CHECK`)
- `status`: `"ok" | "missing" | "warning" | "error"`
- `required`: boolean
- `message`: string (mensagem em `pt-BR` sem jamais incluir valores de segredos)

### `ReadinessReport`
- `readyForProduction`: boolean (`true` apenas quando não há nenhum item `status === "error"` nem `required && status === "missing"`)
- `readyForDemo`: boolean (`true` sempre que não há erro de vazamento de segredos)
- `checkedAt`: string (ISO-8601)
- `checks`: `ReadinessCheckItem[]`
- `summary`: `{ ok: number; missing: number; warning: number; error: number }`
