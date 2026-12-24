---

description: "Actionable, dependency-ordered task list for Fase 3 — Testes Integrados, Prontidão Operacional e Preparo de Publicação Gratuita"
---

# Tasks: Fase 3 — Testes Integrados, Prontidão Operacional e Preparo de Publicação Gratuita

**Input**: Design documents from `/specs/003-fase-3-producao-qualidade/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/cli-and-ci-contracts.md`, `quickstart.md`

**Tests**: Testes integrados de segurança/regras e testes unitários do verificador de prontidão estão incluídos conforme `FR-002` e `FR-003`.

**Organization**: Tarefas agrupadas por User Story (`US1`–`US4`) em ordem de prioridade (`P1` → `P2`).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode rodar em paralelo (arquivos distintos, sem dependência de tarefa incompleta)
- **[Story]**: User Story correspondente (`US1`..`US4`), presente apenas nas fases de User Story
- Todos os caminhos são relativos à raiz do repositório `Saude_Familiar/`

---

## Phase 1: Setup & Scripts Infrastructure

**Purpose**: Preparação da estrutura de scripts de automação, documentação operacional e scripts de conveniência na raiz do monorepo.

- [X] T001 Add `verify:readiness` and `verify:all` scripts in root `package.json` per `contracts/cli-and-ci-contracts.md`

---

## Phase 2: User Story 1 — Verificação Integrada de Qualidade e Isolamento Multi-Família (Priority: P1) 🎯 MVP

**Goal**: Garantir cobertura automatizada determinística de isolamento multi-família, permissões por papel (`admin`/`editor`/`viewer`), proteção do último `admin`, convites, exportação portátil, exclusão em cascata com auditoria e regras de segurança Firebase, executável por um único comando (`npm run verify:all`) e no CI.

**Independent Test**: Executar `npm.cmd --workspace=@saude-familiar/core test` e `npm.cmd run verify:all` sem credenciais externas, confirmando 0 erros em todos os portões.

- [X] T002 [P] [US1] Implement deterministic multi-family security, role enforcement (`admin`/`editor`/`viewer`), invite lifecycle, LGPD export/cascade deletion and `firebase/firestore.rules` + `firebase/storage.rules` structural contract tests in `packages/core/tests/integration-security.test.ts` per `FR-002` and `SC-002`
- [X] T003 [P] [US1] Implement cross-platform unified quality-gate runner executing all 8 gates (`core:typecheck`, `core:test`, `web:test`, `mobile:typecheck`, `mobile:test`, `readiness:security`, `web:build`, `mobile:bundle`) with tabular summary in `scripts/verify-all.mjs` per `FR-001` and `contracts/cli-and-ci-contracts.md §2`
- [X] T004 [P] [US1] Create GitHub Actions CI workflow running `npm ci` and `npm run verify:all` on `push` and `pull_request` to `main` in `.github/workflows/ci.yml` per `FR-004` and `contracts/cli-and-ci-contracts.md §3`

**Checkpoint**: User Story 1 completa — validação integrada e CI automatizado operacionais.

---

## Phase 3: User Story 2 — Preparo e Guia Guiado de Publicação em Camada Gratuita (Priority: P1)

**Goal**: Entregar verificador automatizado de prontidão de produção (sem expor valores de segredos) e guia passo a passo completo de publicação gratuita (Firebase + Gemini + Vercel Hobby).

**Independent Test**: Executar `npm.cmd run verify:readiness`, `node scripts/verify-readiness.mjs --json` e `packages/core/tests/readiness-verifier.test.ts` validando detecção de chaves ausentes, bloqueio de vazamento de segredos e validação de URL HTTPS.

- [X] T005 [P] [US2] Implement testable readiness evaluator producing `ReadinessCheckItem` (`ReadinessCheckItem.scope`, `ReadinessCheckItem.key`, `ReadinessCheckItem.status`, `ReadinessCheckItem.required`, `ReadinessCheckItem.message`) and `ReadinessReport` (`ReadinessReport.readyForProduction`, `ReadinessReport.readyForDemo`, `ReadinessReport.checkedAt`, `ReadinessReport.checks`, `ReadinessReport.summary`) per `data-model.md §2` and `FR-003` in `scripts/readiness-lib.mjs`
- [X] T006 [US2] Implement CLI entrypoint supporting default diagnostic mode, `--strict` pre-production gate and `--json` output without ever printing secret values in `scripts/verify-readiness.mjs` per `contracts/cli-and-ci-contracts.md §1`
- [X] T007 [P] [US2] Write unit tests covering missing env vars, secret leak detection in `NEXT_PUBLIC_*`/`EXPO_PUBLIC_*`, `localhost` vs `https://` mobile API URL validation and `--strict` readiness calculation in `packages/core/tests/readiness-verifier.test.ts` per `FR-003` and `SC-003`
- [X] T008 [P] [US2] Author complete step-by-step free-tier deployment guide (Firebase Auth/Firestore/Storage + R$ 5,00 budget alert + rules/indexes deploy + Gemini API key + Vercel Hobby + EAS Android APK) in `docs/DEPLOY_GRATUITO.md` per `FR-005` and `SC-004`

**Checkpoint**: User Story 2 completa — prontidão automatizada e guia de publicação gratuita prontos.

---

## Phase 4: User Story 3 — Empacotamento e Distribuição Familiar do Aplicativo Android (Priority: P1)

**Goal**: Fornecer identidade visual Android (ícone, ícone adaptativo e splash) vinculada ao `app.json` e checklist de validação ponta a ponta (Smoke Test Web ↔ Android) para o `.apk` instalável.

**Independent Test**: Validar presença dos 3 PNGs em `apps/mobile/assets/`, verificar `apps/mobile/app.json`, rodar `npx.cmd expo export --platform android` sem erros e revisar o checklist em `docs/SMOKE_TEST_PRODUCAO.md`.

- [X] T009 [P] [US3] Generate clean teal `#0D9488` Android app assets (`apps/mobile/assets/icon.png`, `apps/mobile/assets/adaptive-icon.png`, `apps/mobile/assets/splash-icon.png`) and wire `icon`, `splash` and `android.adaptiveIcon` in `apps/mobile/app.json` per `FR-006`
- [X] T010 [P] [US3] Author end-to-end production acceptance checklist (Web + Android real login, bidirectional sync, offline airplane mode, AI exam/vaccine card extraction, native PDF Dossier sharing and `.ics`/Google Calendar export) in `docs/SMOKE_TEST_PRODUCAO.md` per `FR-007` and `SC-005`

**Checkpoint**: User Story 3 completa — app Android pronto para EAS Build `.apk` e validação em produção.

---

## Phase 5: User Story 4 — Manual Operacional da Família, Backup Portátil e Continuidade (Priority: P2)

**Goal**: Entregar guia operacional conciso em português para o administrador familiar gerir papéis, convites, backups JSON periódicos, revogação de acessos e cota gratuita.

**Independent Test**: Revisar `docs/MANUAL_FAMILIA.md` confirmando cobertura dos papéis (`admin`/`editor`/`viewer`), rotina de backup JSON, revogação, troca de celular e aviso não-diagnóstico.

- [X] T011 [P] [US4] Author family operations guide covering role management (`admin`/`editor`/`viewer`), temporary invite codes, quarterly LGPD JSON backup routine, access revocation, device switch recovery, free-tier quota checks and non-diagnostic disclaimer in `docs/MANUAL_FAMILIA.md` per `FR-008`

**Checkpoint**: Todas as 4 User Stories da Fase 3 implementadas.

---

## Phase 6: Polish & Final Verification

**Purpose**: Integração dos links operacionais no `README.md` e execução completa do novo comando `npm.cmd run verify:all`.

- [X] T012 [P] Update `README.md` with direct links to `docs/DEPLOY_GRATUITO.md`, `docs/SMOKE_TEST_PRODUCAO.md`, `docs/MANUAL_FAMILIA.md` and the new `verify:readiness` / `verify:all` commands
- [X] T013 Execute `npm.cmd run verify:all` and `npm.cmd run verify:readiness` to confirm all 8 quality gates pass with 0 errors per `SC-001` and `specs/003-fase-3-producao-qualidade/quickstart.md`

---

## Dependencies & Execution Order

- **Phase 1 (`T001`)** → habilita invocação via `npm.cmd run verify:readiness` e `npm.cmd run verify:all`
- **Phase 2 (`US1`)**, **Phase 3 (`US2`)**, **Phase 4 (`US3`)** e **Phase 5 (`US4`)** podem ser executadas quase inteiramente em paralelo (`[P]`), respeitando apenas `T005 → T006` e `T006 → T003` (pois `verify-all` chama `verify-readiness`)
- **Phase 6 (`T012`, `T013`)** → validação final após todas as histórias concluídas
