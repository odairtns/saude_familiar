# Contracts: CLI de Verificação & Pipeline CI (Fase 3)

**Feature**: `003-fase-3-producao-qualidade` | **Date**: 2026-12-24

## 1. CLI `verify:readiness` (`scripts/verify-readiness.mjs`)

- **Invocação:**
  - `node scripts/verify-readiness.mjs` (modo diagnóstico: imprime relatório em `pt-BR`; retorna exit code `1` apenas em violações críticas de segurança como segredo exposto em variável pública ou asset ausente; retorna `0` se apenas faltam variáveis de nuvem para Modo Demo).
  - `node scripts/verify-readiness.mjs --strict` (modo pré-produção: exige 100% das variáveis obrigatórias de Web + Servidor + Mobile preenchidas e `EXPO_PUBLIC_API_BASE_URL` usando `https://`, retornando exit code `1` se `readyForProduction === false`).
  - `node scripts/verify-readiness.mjs --json` (emite `ReadinessReport` em JSON válido sem valores de segredos).
- **Garantia de Segurança:** Nenhum valor de variável de ambiente é impresso em `stdout` ou `stderr`.

## 2. CLI `verify:all` (`scripts/verify-all.mjs`)

- **Invocação:** `npm.cmd run verify:all` (Windows) ou `npm run verify:all` (Linux/macOS).
- **Etapas executadas em ordem (fail-fast com resumo tabular ao final):**
  1. `core:typecheck` (`@saude-familiar/core`)
  2. `core:test` (inclui testes unitários + `integration-security.test.ts` + `readiness-verifier.test.ts`)
  3. `web:test` (`@saude-familiar/web`)
  4. `mobile:typecheck` (`@saude-familiar/mobile`)
  5. `mobile:test` (`@saude-familiar/mobile`)
  6. `readiness:security` (`node scripts/verify-readiness.mjs`)
  7. `web:build` (`@saude-familiar/web`)
  8. `mobile:bundle` (`expo export --platform android` em diretório temporário limpo ao final)
- **Exit Code:** `0` se todos os 8 portões passarem; `1` caso qualquer portão falhe.

## 3. Pipeline CI (`.github/workflows/ci.yml`)

- **Triggers:** `push` na branch `main` e `pull_request` direcionados a `main`.
- **Ambiente:** `ubuntu-latest`, Node.js `22.x` com cache `npm`.
- **Execução:** `npm ci` seguido de `npm run verify:all`.
