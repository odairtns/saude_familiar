# Tasks: Correções de Bugs e Melhorias de UX da Rodada de Pesquisa com 6 Personas

**Input**: Design documents from `/specs/005-correcoes-ux-pesquisa-personas/`  
**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/api-and-repository.md](./contracts/api-and-repository.md), [quickstart.md](./quickstart.md)

**Organization**: Tarefas organizadas por história de usuário (P0 → P1 → P2) para entrega incremental e validação independente.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode ser executada em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[Story]**: História de usuário correspondente (`[US1]` a `[US5]`)
- Todos os caminhos são relativos à raiz do monorepo `Saude_Familiar`

---

## Phase 1: Setup (Shared CSS & Catalog Preparation)

**Purpose**: Ajustes compartilhados de cascata CSS e catálogo que destravam múltiplas histórias sem conflitos

- [X] T001 Envolver `.card-surface`, `.input-field`, `.btn-primary` e `.btn-secondary` em `@layer components` para permitir overrides utilitários como `w-auto` em `apps/web/src/app/globals.css`
- [X] T002 [P] Ajustar o label de `PAINEL_MULTIPLO` no catálogo removendo o sufixo literal `(Opcional)` em `packages/core/src/catalogs/index.ts`

---

## Phase 2: Foundational (Core Schemas, Utils & Repository Contracts)

**Purpose**: Estender schemas Zod, helpers puros e contratos de repositório em `packages/core` antes das histórias Web (Core-First)

**⚠️ CRITICAL**: Concluir esta fase antes de iniciar as histórias de usuário

- [X] T003 Estender `auditLogSchema` (`AuditLog.actorName`, `AuditLog.actorEmail`, `AuditLog.action`, `AuditLog.summary`, `AuditLog.createdAt`), `medicationSchema` (`Medication.lastDoseTakenAt`, `Medication.lastDoseRecordedBy`, `Medication.lastDoseNotes`), `appointmentSchema` (`Appointment.recurrencePattern`, `Appointment.recurrenceGroupId`) e exportar `DossierSectionSelection` conforme `data-model.md` em `packages/core/src/schemas/index.ts`
- [X] T004 [P] Implementar os helpers puros `mapFirebaseAuthError`, `formatDateTimePtBr`, `formatAuditLogEntry`, `computeNiceYDomain` e `generateRecurringAppointmentDates` conforme `contracts/api-and-repository.md` em `packages/core/src/utils/index.ts`
- [X] T005 Estender `HealthDataRepository` com `AuditActorContext`, `MoveProfileResult` (ver `ProfileMoveResult` em `data-model.md`), `moveProfileToFamily` e `recordMedicationDose` em `packages/core/src/repositories/types.ts`
- [X] T006 [P] Implementar `moveProfileToFamily`, `recordMedicationDose` e preenchimento de `AuditLog.actorName`, `AuditLog.actorEmail` e `AuditLog.summary` (conforme `data-model.md`) em `packages/core/src/repositories/demo-repository.ts`
- [X] T007 [P] Implementar `moveProfileToFamily`, `recordMedicationDose` e preenchimento de `AuditLog.actorName`, `AuditLog.actorEmail` e `AuditLog.summary` (conforme `data-model.md`) em `packages/core/src/repositories/firebase-repository.ts`
- [X] T008 Garantir exportação de todos os novos tipos e helpers em `packages/core/src/index.ts`
- [X] T009 [P] Adicionar testes unitários cobrindo `mapFirebaseAuthError`, `formatDateTimePtBr`, `formatAuditLogEntry`, `computeNiceYDomain`, `generateRecurringAppointmentDates`, `moveProfileToFamily` e `recordMedicationDose` em `packages/core/tests/ux-round-improvements.test.ts`

**Checkpoint**: `npm run typecheck` e `npm run test:core` devem passar com todos os contratos de `@saude-familiar/core` prontos.

---

## Phase 3: User Story 1 — Entrada Confiável, Redirecionamento Imediato e Identidade Real (Priority: P0) 🎯 MVP

**Goal**: Eliminar o bug bloqueante de redirecionamento pós-login/cadastro, usar o `Nome completo` real na criação do núcleo, traduzir erros do Firebase Auth, adicionar "mostrar/ocultar senha", `Esqueci minha senha` e páginas públicas de Termos de Uso e Política de Privacidade.

**Independent Test**: Em aba limpa (`/login`), criar conta com Nome completo, E-mail e Senha em Desktop `1440x900` e Mobile `390x844`; confirmar redirecionamento imediato para `/`, núcleo nomeado com o primeiro nome informado, erro traduzido em português em tentativa duplicada, link `Esqueci minha senha` e páginas `/termos` e `/privacidade-politica` acessíveis sem login.

### Implementation for User Story 1

- [X] T010 [P] [US1] Criar página pública estática de Termos de Uso em `apps/web/src/app/termos/page.tsx`
- [X] T011 [P] [US1] Criar página pública estática de Política de Privacidade e LGPD em `apps/web/src/app/privacidade-politica/page.tsx`
- [X] T012 [US1] Corrigir race condition de `signUpWithEmail` e `signInWithEmail` (aguardando `updateProfile` antes de criar o núcleo familiar, atualizando `user` antes de resolver a Promise e adicionando `resetPassword(email)`) em `apps/web/src/lib/app-context.tsx`
- [X] T013 [US1] Atualizar tela `/login` com tradução de erros via `mapFirebaseAuthError`, limpeza de alertas ao trocar modo, botão mostrar/ocultar senha, fluxo `Esqueci minha senha`, divisor contextual (`ou crie sua conta`), hierarquia visual equilibrada do Modo Demonstração, rodapé ajustado acima da dobra em `1440x900` e links para `/termos` e `/privacidade-politica` em `apps/web/src/app/login/page.tsx`

**Checkpoint**: User Story 1 concluída e validável isoladamente no fluxo `/login` → `/`.

---

## Phase 4: User Story 2 — Onboarding Inclusivo e Formulário Inicial Enxuto (Priority: P1)

**Goal**: Remover o viés pediátrico/gestacional do primeiro perfil, oferecer escolha explícita de contexto inicial, recolher campos perinatais por padrão em novos perfis infantis e exibir CTAs de próximo passo após salvar.

**Independent Test**: Criar um perfil adulto/titular e um perfil infantil em `/perfil`; confirmar ausência de perguntas neonatais abertas por padrão, subtítulo coerente com o tipo escolhido e botões `Ir para Consulta Rápida` e `Adicionar outro perfil` junto à mensagem de sucesso.

### Implementation for User Story 2

- [X] T014 [US2] Adicionar seletor inicial de contexto (`Meu perfil (Adulto)`, `Familiar Adulto / Idoso`, `Criança / Adolescente`) ao iniciar novo perfil, recolher `Dados Gestacionais e Perinatais` por padrão em novos perfis infantis com botão explícito de expansão, tornar o subtítulo da página dinâmico conforme `profileType` e adicionar botões `Ir para Consulta Rápida` e `Adicionar outro perfil` junto ao feedback de salvamento em `apps/web/src/app/(app)/perfil/page.tsx`

**Checkpoint**: User Story 2 concluída e validável isoladamente em `/perfil`.

---

## Phase 5: User Story 3 — Governança, Compartilhamento Seguro e Auditoria Rastreável (Priority: P1)

**Goal**: Proteger cenários de guarda compartilhada com convite padrão `Leitor`, aviso de escopo por núcleo, migração de perfil entre núcleos (`moveProfileToFamily`), proteção do único admin, Trilha de Auditoria em português com autor e horário (`HH:mm`), e exclusão completa da conta do usuário.

**Independent Test**: Em `/familia`, verificar papel padrão `Leitor`, aviso de escopo, bloqueio de auto-rebaixamento do único admin e mover um perfil para outro núcleo; em `/privacidade`, verificar Trilha de Auditoria exibindo autor + data/hora (`HH:mm`) + descrição em português e testar o fluxo de `Exclusão Completa da Conta`.

### Implementation for User Story 3

- [X] T015 [P] [US3] Criar helper server-side de exclusão definitiva de conta (limpando núcleos exclusivos em cascata, vínculos em núcleos compartilhados, `users/{uid}` e Firebase Auth) em `apps/web/src/lib/api/account-delete.ts`
- [X] T016 [US3] Criar rota `POST /api/account/delete` validando `Authorization: Bearer <idToken>` e confirmação `"EXCLUIR"` conforme `contracts/api-and-repository.md` em `apps/web/src/app/api/account/delete/route.ts`
- [X] T017 [P] [US3] Adicionar testes automatizados da rota `/api/account/delete` (token ausente, confirmação inválida, exclusão com sucesso) em `apps/web/tests/account-delete.test.ts`
- [X] T018 [US3] Expor método `deleteAccount(confirmation: string)` em `apps/web/src/lib/app-context.tsx` (suportando modo real via `/api/account/delete` e modo demonstração)
- [X] T019 [US3] Atualizar `/familia` com papel padrão de convite `viewer` (`Leitor`), aviso explícito de que o convite compartilha todos os perfis do núcleo, trava de proteção no dropdown do único `admin`, fluxo de `Mover perfil para outro núcleo` usando `moveProfileToFamily` e ajuste de placeholder sem corte no mobile em `apps/web/src/app/(app)/familia/page.tsx`
- [X] T020 [US3] Atualizar `/privacidade` para renderizar a Trilha de Auditoria usando `formatAuditLogEntry` (autor, data/hora `HH:mm` e descrição em português sem IDs crus), links para `/termos` e `/privacidade-politica`, e seção `Exclusão Completa da Conta` com confirmação forte em `apps/web/src/app/(app)/privacidade/page.tsx`

**Checkpoint**: User Story 3 concluída e validável isoladamente em `/familia`, `/privacidade` e `apps/web/tests/account-delete.test.ts`.

---

## Phase 6: User Story 4 — Contexto do Paciente, Dossiê PDF Completo/Configurável e Rotina Clínica (Priority: P1)

**Goal**: Reforçar qual paciente está ativo em todos os formulários clínicos, exibir banner de alergias em Medicações, adicionar check-in de última dose, recorrência em Consultas e tornar o Dossiê PDF completo, configurável por checkboxes e sem flash de "0 medicações".

**Independent Test**: Alternar entre 2 perfis e verificar badge `Para: <Nome>` em Medicações, Exames e Cirurgias + banner de alergias em Medicações; registrar última dose em uma medicação ativa; criar consulta recorrente semanal (4 sessões); abrir `/dossie`, confirmar skeleton de carregamento, alternar checkboxes de seções (incluindo Cirurgias, Vacinas, Consultas e Especialistas) e exportar PDF.

### Implementation for User Story 4

- [X] T021 [P] [US4] Atualizar `generateDossierPdf` para aceitar `sections: DossierSectionSelection` (conforme `data-model.md`) e `professionals: Professional[]`, respeitando a seleção de blocos e incluindo seção de Especialistas vinculados em `apps/web/src/components/pdf/dossier-pdf-generator.ts`
- [X] T022 [US4] Atualizar `/dossie` com estado `loading` (skeleton/carregamento antes de exibir contadores), checkboxes de seleção de seções (`DossierSectionSelection`), carregamento de especialistas vinculados e renderização completa na prévia de Cirurgias e Internações, Vacinas, Consultas/Terapias e Especialistas em `apps/web/src/app/(app)/dossie/page.tsx`
- [X] T023 [P] [US4] Atualizar `/medicacoes` para exibir badge `Para: <Nome>` no cabeçalho/formulário, banner persistente com as alergias do paciente ativo, botão `Registrar dose tomada` (`recordMedicationDose`, exibindo `Medication.lastDoseTakenAt` e `Medication.lastDoseRecordedBy` conforme `data-model.md`) e rótulos claros nos botões de ação (`Editar`, `Excluir`) em `apps/web/src/app/(app)/medicacoes/page.tsx`
- [X] T024 [P] [US4] Atualizar `/consultas` para suportar criação recorrente (`Appointment.recurrencePattern` semanal/quinzenal/mensal e `Appointment.recurrenceGroupId` conforme `data-model.md`, usando `generateRecurringAppointmentDates` de 2 a 24 sessões), exibir badge `Para: <Nome>` e simplificar rótulos de agenda (`Salvar na agenda (.ics)`) e ações (`Editar`, `Excluir`) em `apps/web/src/app/(app)/consultas/page.tsx`
- [X] T025 [P] [US4] Exibir badge `Para: <Nome>` no cabeçalho e formulário de cirurgias/internações em `apps/web/src/app/(app)/cirurgias-internacoes/page.tsx`

**Checkpoint**: User Story 4 concluída e validável isoladamente em `/dossie`, `/medicacoes`, `/consultas` e `/cirurgias-internacoes`.

---

## Phase 7: User Story 5 — Acessibilidade para Baixo Letramento Digital, Gráficos e Polimento Visual (Priority: P2)

**Goal**: Corrigir layout/escala/renderização dos gráficos de evolução e tag opcional de exames, eliminar overflow horizontal no cabeçalho mobile, corrigir destaque duplo na sidebar, ajustar contraste/microcopy/rótulos de ícones para iniciantes e eliminar sobreposições no mobile.

**Independent Test**: Em `1440x900`, conferir filtros horizontais e linha SVG imediata com eixo Y arredondado em `/exames`, sidebar destacando apenas 1 rota ativa, e input de arquivo estilizado no Modo Escuro; em `390x844`, conferir zero scroll horizontal no cabeçalho com 2+ perfis, FAB `+` sem sobrepor cards, inputs alinhados em `/especialistas`, badge `0` em cor neutra/verde e CTAs diretos nos empty states do Dashboard.

### Implementation for User Story 5

- [X] T026 [P] [US5] Refatorar `BiomarkerChart` para filtros horizontais responsivos (`sm:flex-row`), eixo Y via `computeNiceYDomain` e `<Line isAnimationActive={false} connectNulls />` em `apps/web/src/components/exams/biomarker-chart.tsx`
- [X] T027 [P] [US5] Atualizar `ExamExtractionReviewModal` para exibir badge `Para: <Nome>`, estilizar `<input type="file">` para Modo Escuro e evitar salvar/exibir o texto literal `(Opcional)` no tipo de exame em `apps/web/src/components/exams/exam-extraction-review-modal.tsx`
- [X] T028 [P] [US5] Atualizar `/exames` para omitir badge literal `(Opcional)` nos cards quando `examTypeCode === "PAINEL_MULTIPLO"` e adicionar rótulos claros nos botões de editar/excluir em `apps/web/src/app/(app)/exames/page.tsx`
- [X] T029 [P] [US5] Atualizar `ProfileSwitcher` para truncar o nome do núcleo sem gerar barra de rolagem horizontal em `390x844`, evitar piscada dupla nas pílulas de perfil durante `loading` e exibir rótulos/tooltips claros para `Tema` e `Sair` em `apps/web/src/components/layout/profile-switcher.tsx`
- [X] T030 [P] [US5] Atualizar `AppShell` para garantir exclusividade absoluta do item ativo na sidebar desktop (normalizando `pathname` e sem destaque residual), unificar nomenclatura (`Medicações` na barra mobile), melhorar contraste de textos auxiliares e ajustar espaçamento do botão flutuante `+` (com rótulo acessível) em `390x844` em `apps/web/src/components/layout/app-shell.tsx`
- [X] T031 [P] [US5] Atualizar Dashboard para usar badge neutro/verde quando contagem de exames alterados for `0`, simplificar microcopy (`Exames Alterados (Biomarcadores)`), melhorar contraste de textos auxiliares e adicionar CTAs diretos nos empty states em `apps/web/src/app/(app)/page.tsx`
- [X] T032 [P] [US5] Ajustar alinhamento responsivo do campo de busca mobile em `apps/web/src/app/(app)/especialistas/page.tsx`

**Checkpoint**: User Story 5 concluída e validável isoladamente em desktop (`1440x900`) e mobile (`390x844`).

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Verificação final dos Quality Gates da Constituição (`typecheck`, `test`, `build`) e validação ponta a ponta conforme `quickstart.md`

- [X] T033 Executar `npm run typecheck` em todos os workspaces (`@saude-familiar/core`, `@saude-familiar/web`, `@saude-familiar/mobile`) e corrigir qualquer erro de tipagem
- [X] T034 Executar `npm test` (core, web e mobile) e confirmar 100% dos testes verdes
- [X] T035 Executar `npm run build` em `apps/web` e validar os cenários de `specs/005-correcoes-ux-pesquisa-personas/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: Sem dependências — executa primeiro (`T001–T002`).
- **Phase 2 (Foundational)**: Depende de Phase 1 — **BLOQUEIA** US1–US5 (`T003–T009`).
- **Phase 3 (US1 — P0 MVP)**: Depende de Phase 2 (`T010–T013`).
- **Phase 4 (US2 — P1)**: Depende de Phase 2 (`T014`). Independente de US1.
- **Phase 5 (US3 — P1)**: Depende de Phase 2 (`T015–T020`). `T018` compartilha `app-context.tsx` com `T012` (executar após `T012`).
- **Phase 6 (US4 — P1)**: Depende de Phase 2 (`T021–T025`). Independente de US1–US3.
- **Phase 7 (US5 — P2)**: Depende de Phase 1 (`T001–T002`) e Phase 2 (`T004`). Independente de US1–US4.
- **Phase 8 (Polish & Quality Gates)**: Depende da conclusão de todas as histórias (`T033–T035`).

### Parallel Opportunities

- **Phase 2**: `T004`, `T006`, `T007`, `T009` podem rodar em paralelo após `T003`/`T005`.
- **Phase 3 (US1)**: `T010` (`/termos`) e `T011` (`/privacidade-politica`) em paralelo com `T012`.
- **Phase 5 (US3)**: `T015`, `T017` em paralelo; `T019` e `T020` em paralelo após `T018`.
- **Phase 6 (US4)**: `T021`, `T023`, `T024` e `T025` em paralelo (arquivos distintos).
- **Phase 7 (US5)**: `T026`, `T027`, `T028`, `T029`, `T030`, `T031` e `T032` todos em paralelo (7 arquivos distintos).

## Implementation Strategy

1. **MVP Imediato**: Concluir **Phase 1 + Phase 2 + Phase 3 (US1)** para destravar a porta de entrada (`/login`, redirecionamento, nome real do núcleo e páginas legais).
2. **Incremento P1**: Concluir **US2 (Onboarding)** + **US3 (Governança/Auditoria)** + **US4 (Dossiê/Rotina Clínica)**.
3. **Incremento P2 + Quality Gates**: Concluir **US5 (Acessibilidade/Gráficos/Polimento)** + **Phase 8 (`typecheck`, `test`, `build`)**.
