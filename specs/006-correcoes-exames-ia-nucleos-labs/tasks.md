# Tasks: Correções de Exames, Extração IA (Laudos Evolutivos e Completos), Laboratórios Globais, Núcleo Padrão e Dossiê

**Input**: Design documents from `/specs/006-correcoes-exames-ia-nucleos-labs/`  
**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/api-and-repository.md](./contracts/api-and-repository.md), [quickstart.md](./quickstart.md)

**Organization**: Tarefas organizadas por história de usuário (P0 → P1 → P2) para entrega incremental e validação independente.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode ser executada em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[Story]**: História de usuário correspondente (`[US1]` a `[US5]`)
- Todos os caminhos são relativos à raiz do monorepo `Saude_Familiar`

---

## Phase 1: Setup (Firestore Security Rules)

**Purpose**: Liberar a coleção global de metadados cadastrais `globalLabs` nas regras do Firestore preservando o isolamento clínico multi-tenant

- [X] T001 Adicionar regra `match /globalLabs/{labId}` para usuários autenticados conforme `contracts/api-and-repository.md` em `firebase/firestore.rules`

---

## Phase 2: Foundational (Core Schemas & Repository Contracts)

**Purpose**: Estender schemas Zod e repositórios (`Demo` + `Firebase`) em `packages/core` antes das histórias Web e Android (Core-First)

**⚠️ CRITICAL**: Concluir esta fase antes de iniciar as histórias de usuário

- [X] T002 Estender `userProfileSchema` (`UserProfile.defaultFamilyId`), `labSchema` (`Lab.scope`, `Lab.createdBy`), `ExtractedBiomarkerSuggestion` (`ExtractedBiomarkerSuggestion.measuredAt`) e `ExamExtractionResponse` (`ExamExtractionResponse.documentKind`, `ExamExtractionResponse.suggestedProfessionalName`) conforme `data-model.md` em `packages/core/src/schemas/index.ts`
- [X] T003 Estender `HealthDataRepository` com `getDefaultFamilyId(uid)` e `setDefaultFamilyId(uid, familyId)` conforme `contracts/api-and-repository.md` em `packages/core/src/repositories/types.ts`
- [X] T004 [P] Atualizar `DemoHealthRepository` para compartilhar `globalLabs` entre todos os núcleos (mesclando `Lab.scope` e `Lab.createdBy` conforme `data-model.md`) e implementar `getDefaultFamilyId`/`setDefaultFamilyId` (`UserProfile.defaultFamilyId` conforme `data-model.md`) em `packages/core/src/repositories/demo-repository.ts`
- [X] T005 [P] Atualizar `FirebaseHealthRepository` para gravar/listar laboratórios na coleção global `globalLabs` (mesclando retrocompatível com `families/{familyId}/labs` legados, usando `Lab.scope` e `Lab.createdBy` conforme `data-model.md`) e implementar `getDefaultFamilyId`/`setDefaultFamilyId` em `users/{uid}` (`UserProfile.defaultFamilyId` conforme `data-model.md`) em `packages/core/src/repositories/firebase-repository.ts`
- [X] T006 [P] Adicionar testes unitários validando `globalLabs` compartilhado entre múltiplos núcleos e persistência de `defaultFamilyId` em `packages/core/tests/feature-006-core.test.ts`

**Checkpoint**: `npm run typecheck` e `npm run test:core` devem passar com os novos contratos de `@saude-familiar/core`.

---

## Phase 3: User Story 1 — Cadastro Inline de Laboratório e Upload Múltiplo de Exames sem Erro (Priority: P0) 🎯 MVP

**Goal**: Corrigir o erro ao cadastrar laboratório (e profissional) inline dentro da ficha de exame e garantir fluxo completo para upload de vários arquivos (lote contínuo + múltiplos anexos no mesmo exame).

**Independent Test**: Abrir `+ Novo Exame / Laudo` em `/exames`, cadastrar um novo laboratório inline via `+ Novo laboratório` sem erro ou fechamento do modal; selecionar 2 arquivos em `Upload em Lote (até 10)`, conferir faixa `Arquivo 1 de 2` e avanço automático para `2 de 2` ao salvar; selecionar 2 arquivos no seletor interno do modal e confirmar ambos anexados ao salvar.

### Implementation for User Story 1

- [X] T007 [P] [US1] Substituir `<form>` aninhado interno por diálogo com `type="button"`, `e.stopPropagation()`, estado `saving` e tratamento de erro inline em `LabSelect` e `ProfessionalSelect` em `apps/web/src/components/selectors/entity-selectors.tsx`
- [X] T008 [US1] Atualizar `ExamesPage` para passar `batchInfo` (`current`, `total`, `remainingNames`) e `onSkipBatchItem` para `ExamExtractionReviewModal`, mantendo o modal aberto ao avançar para o próximo arquivo do lote em `apps/web/src/app/(app)/exames/page.tsx`
- [X] T009 [US1] Atualizar `ExamExtractionReviewModal` para suportar múltiplos anexos (`files: File[]` com `multiple` e remoção individual) no mesmo exame, exibir cabeçalho de progresso do `Upload em Lote` (`Arquivo X de Y` + botão `Pular`) e só fechar automaticamente quando o último arquivo do lote for salvo em `apps/web/src/components/exams/exam-extraction-review-modal.tsx`

**Checkpoint**: User Story 1 concluída e validável isoladamente em `/exames`.

---

## Phase 4: User Story 2 — Extração Assistida por IA Confiável para Laudos Evolutivos e Laudos Completos (Priority: P0) 🎯 MVP

**Goal**: Corrigir a extração por IA em produção (eliminando falso erro "arquivo ilegível ou protegido por senha"), suportar os 3 PDFs reais (2 Laudos Evolutivos multi-data e 1 Laudo Completo Delboni/Salomão Zoppi/DASA de 7 páginas) e popular gráficos históricos a partir das datas individuais extraídas.

**Independent Test**: Executar `npm run test:web` validando extração simulada de Laudo Evolutivo (múltiplas colunas de data com `measuredAt`), Laudo Completo multipágina (Delboni/DASA com `suggestedLabName` e `suggestedProfessionalName`) e classificação diferenciada de erros (`429`, `502`, `503`, `504`, `422`); no modal de revisão, confirmar exibição da coluna `Data da Coleta` por biomarcador e auto-seleção de laboratório.

### Implementation for User Story 2

- [X] T010 [P] [US2] Adicionar `export const maxDuration = 60;` na rota de extração de exames em `apps/web/src/app/api/exams/extract/route.ts`
- [X] T011 [US2] Refatorar `handleExamExtract` e `defaultExtractWithGemini` com fallback ordenado de modelos Gemini, `maxOutputTokens: 8192`, prompt brasileiro especializado para Laudos Evolutivos (`ExtractedBiomarkerSuggestion.measuredAt` conforme `data-model.md`) e Laudos Completos (`ExamExtractionResponse.documentKind` e `ExamExtractionResponse.suggestedProfessionalName` conforme `data-model.md`), parsing JSON resiliente (removendo cercas markdown), logging diagnóstico no servidor e classificação honesta de erros (`AI_QUOTA_EXCEEDED`, `AI_TIMEOUT`, `AI_UNAVAILABLE`, `AI_PARSE_ERROR`, `UNREADABLE_DOCUMENT`) em `apps/web/src/lib/api/exam-extract.ts`
- [X] T012 [US2] Atualizar `ExamExtractionReviewModal` para exibir/editar `measuredAt` por linha de biomarcador (usando `row.measuredAt || examDate` ao salvar), exibir aviso contextual quando `documentKind === "laudo_evolutivo"` e pré-selecionar laboratório correspondente a `suggestedLabName` em `apps/web/src/components/exams/exam-extraction-review-modal.tsx`
- [X] T013 [P] [US2] Expandir testes automatizados cobrindo Laudo Evolutivo multi-data (PT-BR com vírgulas, milhares e `Inferior a`), Laudo Completo DASA/Delboni, sanitização de JSON com cercas markdown e classificação de erros `429`/`502`/`503`/`422` em `apps/web/tests/exam-extract.test.ts`

**Checkpoint**: User Story 2 concluída e validável via `npm run test:web` e teste real em `/exames`.

---

## Phase 5: User Story 3 — Núcleo Familiar Padrão Persistente (Priority: P1)

**Goal**: Persistir o núcleo familiar padrão escolhido pelo usuário (Web e Android) para que o recarregamento da página nunca altere o núcleo ativo inesperadamente.

**Independent Test**: Em `/familia` (Web e Android), clicar em `Definir como padrão` em um núcleo secundário, recarregar a página e confirmar abertura automática no núcleo escolhido.

### Implementation for User Story 3

- [X] T014 [P] [US3] Persistir e carregar `defaultFamilyId` (`localStorage` + `repository.getDefaultFamilyId` / `setDefaultFamilyId`) e expor `defaultFamilyId` e `setDefaultFamily(familyId)` em `apps/web/src/lib/app-context.tsx`
- [X] T015 [P] [US3] Persistir e carregar `defaultFamilyId` (`AsyncStorage` + `repository.getDefaultFamilyId` / `setDefaultFamilyId`) e expor `defaultFamilyId` e `setDefaultFamily(familyId)` em `apps/mobile/src/lib/mobile-context.tsx`
- [X] T016 [US3] Adicionar badge `Padrão` e botão `Definir como padrão` na listagem de núcleos em `apps/web/src/app/(app)/familia/page.tsx`
- [X] T017 [P] [US3] Adicionar badge `Padrão` e botão `Definir como padrão` na tela de núcleos Android em `apps/mobile/app/more/family.tsx`

**Checkpoint**: User Story 3 concluída em Web e Android.

---

## Phase 6: User Story 4 — Cadastro Global de Laboratórios e Clínicas (Priority: P1)

**Goal**: Expor e comunicar o catálogo global de laboratórios e clínicas compartilhado entre todos os núcleos familiares.

**Independent Test**: Cadastrar um laboratório em `/laboratorios` no Núcleo A, alternar para o Núcleo B e confirmar o mesmo laboratório disponível em `/laboratorios` e no seletor de `/exames`.

### Implementation for User Story 4

- [X] T018 [US4] Atualizar subtítulo e feedback da tela de laboratórios indicando que o catálogo é global e compartilhado entre todos os núcleos em `apps/web/src/app/(app)/laboratorios/page.tsx`

**Checkpoint**: User Story 4 concluída (camada de repositório global já pronta na Phase 2).

---

## Phase 7: User Story 5 — Marcar / Desmarcar Todos os Blocos no Dossiê PDF (Priority: P2)

**Goal**: Permitir selecionar ou limpar todos os blocos do Dossiê PDF em 1 clique tanto na Web quanto no Android.

**Independent Test**: Em `/dossie` (Web) e `(tabs)/dossier.tsx` (Android), clicar em `Desmarcar todos` e depois em `Marcar todos`, verificando atualização imediata dos checkboxes e da prévia.

### Implementation for User Story 5

- [X] T019 [P] [US5] Adicionar botão alternável `Marcar todos` / `Desmarcar todos` no cabeçalho do seletor de blocos em `apps/web/src/app/(app)/dossie/page.tsx`
- [X] T020 [P] [US5] Adicionar botão alternável `Marcar todos` / `Desmarcar todos` no seletor de blocos Android em `apps/mobile/app/(tabs)/dossier.tsx`

**Checkpoint**: User Story 5 concluída em Web e Android.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Verificação completa dos Quality Gates da Constituição (`typecheck`, `test`, `build`)

- [X] T021 Executar `npm run typecheck` em todos os workspaces (`@saude-familiar/core`, `@saude-familiar/web`, `@saude-familiar/mobile`)
- [X] T022 Executar `npm test` (core, web e mobile) confirmando 100% dos testes verdes
- [X] T023 Executar `npm run build` em `apps/web` e validar os cenários de `specs/006-correcoes-exames-ia-nucleos-labs/quickstart.md`

---

## Dependencies & Execution Order

- **Phase 1 (`T001`)** e **Phase 2 (`T002–T006`)**: executam primeiro e destravam US1–US5.
- **US1 (`T007–T009`)** e **US2 (`T010–T013`)**: `T009` e `T012` compartilham `exam-extraction-review-modal.tsx` (executar `T009` seguido de `T012` ou em uma edição coordenada).
- **US3 (`T014–T017`)**, **US4 (`T018`)** e **US5 (`T019–T020`)**: independentes entre si e paralelizáveis após Phase 2.
- **Phase 8 (`T021–T023`)**: após todas as histórias concluídas.

## Implementation Strategy

1. **MVP Crítico**: Phase 1 + Phase 2 + US1 (`LabSelect` + upload múltiplo/lote) + US2 (extração IA para Laudos Evolutivos e Completos).
2. **Governança e Produtividade**: US3 (núcleo padrão) + US4 (laboratórios globais) + US5 (`Marcar/Desmarcar todos` no Dossiê).
3. **Validação e Deploy**: Phase 8 (`typecheck`, `test`, `build`) + deploy de `firebase/firestore.rules` e Vercel.
