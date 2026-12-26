---

description: "Actionable, dependency-ordered task list for Linhagem (Ramo Materno / Paterno) no Histórico Familiar"
---

# Tasks: Linhagem (Ramo Materno / Paterno) no Histórico Familiar

**Input**: Design documents from `/specs/004-linhagem-historico-familiar/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `quickstart.md`

**Tests**: Testes unitários no `@saude-familiar/core` e `@saude-familiar/mobile` incluídos conforme Portões de Qualidade da Constituição (`v1.0.0`).

**Organization**: Tarefas agrupadas por User Story (`US1`–`US3`) em ordem de prioridade (`P1` → `P2`).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode rodar em paralelo (arquivos distintos, sem dependência de tarefa incompleta)
- **[Story]**: User Story correspondente (`US1`..`US3`), presente apenas nas fases de User Story
- Todos os caminhos são relativos à raiz do repositório `Saude_Familiar/`

---

## Phase 1: Foundational (Core Shared Domain — Blocking Prerequisite)

**Purpose**: Estender o núcleo compartilhado `@saude-familiar/core` com o catálogo `FAMILY_LINEAGES`, o campo retrocompatível `FamilyHistoryItem.lineage` e os helpers puros de inferência, formatação sem redundância, agrupamento e cópia entre irmãos.

- [X] T001 [P] Add `FAMILY_LINEAGES` catalog (`maternal`, `paternal`, `direct`) and `FamilyLineage` type in `packages/core/src/catalogs/index.ts` per `data-model.md` and `FR-001`
- [X] T002 [P] Add optional `FamilyHistoryItem.lineage` (`familyLineageSchema`) in `packages/core/src/schemas/index.ts` and update demo seed items with explicit `lineage` in `packages/core/src/repositories/demo-seed.ts` per `data-model.md` (`FamilyHistoryItem.lineage`) and `FR-001`
- [X] T003 Implement `inferFamilyLineage`, `resolveFamilyLineage`, `formatFamilyHistoryKinshipLabel` (avoiding redundant labels) and update `groupFamilyHistoryByKinship` and `deduplicateFamilyHistoryCopy` (keying on `condition + kinship + lineage` and preserving `lineage`) in `packages/core/src/utils/index.ts` per `FR-003`, `FR-004`, `FR-006` and `FR-007`

**Checkpoint**: Núcleo `@saude-familiar/core` pronto — Web e Android podem consumir o campo `lineage` e os helpers.

---

## Phase 2: User Stories 1 & 2 — Cadastro, Edição, Visualização e Filtro por Ramo da Família (Priority: P1) 🎯 MVP

**Goal**: Permitir selecionar/editar **Ramo da Família** (*Lado Materno (Mãe)*, *Lado Paterno (Pai)*, *Não se aplica / Direto*) com pré-seleção automática por parentesco, selos visuais e filtro por ramo na Web e no Android.

**Independent Test**: Cadastrar "Bisavô" (Lado Paterno) e "Bisavô" (Lado Materno) na Web e no Android, testar pré-seleção automática ao trocar o parentesco e filtrar por **Todos / Lado Materno / Lado Paterno / Direto**.

- [X] T004 [P] [US1] Add explicit **Ramo da Família** selector (auto-filled via `inferFamilyLineage`, editable for custom/Outro kinship), lineage badges and lineage filter bar (`Todos` / `Lado Materno` / `Lado Paterno` / `Direto / Outros`) in `apps/web/src/app/historico-familiar/page.tsx` per `FR-002`, `FR-003` and `FR-005`
- [X] T005 [P] [US2] Add explicit **Ramo da Família** selector (auto-filled via `inferFamilyLineage`, editable for custom/Outro kinship), explicit field labels, `canEdit` viewer guard, Safe Area bottom padding, lineage badges and lineage filter bar in `apps/mobile/app/more/family-history.tsx` per `FR-002`, `FR-003` and `FR-005`

**Checkpoint**: Paridade completa Web + Android para cadastro, edição, exibição e filtro por ramo.

---

## Phase 3: User Story 3 — Testes Unitários de Linhagem, Cópia entre Irmãos e Dossiê PDF (Priority: P2)

**Goal**: Garantir cobertura automatizada de inferência retrocompatível, formatação sem redundância, deduplicação na cópia entre irmãos (distinguindo ramos diferentes) e exibição limpa no Dossiê PDF.

**Independent Test**: Executar `npm.cmd --workspace=@saude-familiar/core test` e `npm.cmd --workspace=@saude-familiar/mobile test`.

- [X] T006 [P] [US3] Add unit tests for `inferFamilyLineage`, `resolveFamilyLineage`, `formatFamilyHistoryKinshipLabel` (non-redundant), `groupFamilyHistoryByKinship` and `deduplicateFamilyHistoryCopy` (preserving `lineage` and distinguishing maternal vs paternal custom relatives) in `packages/core/tests/core-domain.test.ts` per `SC-002` and `SC-004`
- [X] T007 [P] [US3] Extend `apps/mobile/tests/dossier-html.test.ts` to assert that custom relatives with `lineage` render with their branch (`Bisavô — Lado Paterno`) while explicit maternal/paternal relatives do not duplicate the branch label per `FR-006` and `SC-003`

---

## Phase 4: Final Verification

**Purpose**: Validar todos os portões de qualidade do monorepo sem regressões.

- [X] T008 Run `npm.cmd --workspace=@saude-familiar/core run typecheck`, `npm.cmd --workspace=@saude-familiar/core test`, `npm.cmd --workspace=@saude-familiar/mobile run typecheck`, `npm.cmd --workspace=@saude-familiar/mobile test`, `npm.cmd --workspace=@saude-familiar/web test` and `npm.cmd --workspace=@saude-familiar/web run build` per `specs/004-linhagem-historico-familiar/quickstart.md`

---

## Dependencies & Execution Order

- **Phase 1 (`T001`, `T002` → `T003`)** → desbloqueia **Phases 2 e 3**
- **Phase 2 (`T004`, `T005`)** e **Phase 3 (`T006`, `T007`)** podem rodar em paralelo (`[P]`) após `T003`
- **Phase 4 (`T008`)** → validação final
