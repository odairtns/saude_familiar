---

description: "Actionable, dependency-ordered task list for Fase 1 — Plataforma Web Completa e Núcleo de Saúde Familiar"
---

# Tasks: Fase 1 — Plataforma Web Completa e Núcleo de Saúde Familiar

**Input**: Design documents from `/specs/001-fase-1-plataforma-web/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/api-contracts.md`, `quickstart.md`

**Tests**: Testes unitários e de contrato (Vitest) estão incluídos nos pontos críticos conforme os Portões de Qualidade da Constituição (`v1.0.0`).

**Organization**: Tarefas agrupadas por User Story (`US1`–`US6`) em ordem de prioridade (`P1` → `P2` → `P3`) para permitir entrega incremental e validação independente.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode rodar em paralelo (arquivos distintos, sem dependência de tarefa incompleta)
- **[Story]**: User Story correspondente (`US1`..`US6`), presente apenas nas fases de User Story
- Todos os caminhos são relativos à raiz do repositório `Saude_Familiar/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Inicialização do monorepo TypeScript (`npm workspaces`), pacotes base e regras de segurança do Firebase.

- [X] T001 Create root monorepo configuration (`npm workspaces` for `packages/*` and `apps/*`), shared TypeScript config and ignores in `package.json`, `tsconfig.base.json`, and `.gitignore`
- [X] T002 Initialize `@saude-familiar/core` package with TypeScript, Zod, Firebase SDK and Vitest configuration in `packages/core/package.json`, `packages/core/tsconfig.json`, and `packages/core/vitest.config.ts`
- [X] T003 [P] Initialize `@saude-familiar/web` (Next.js App Router, React, Tailwind CSS, `lucide-react`, `recharts`, `jspdf`, `firebase`, `firebase-admin`, `@google/genai`, Vitest) in `apps/web/package.json`, `apps/web/next.config.ts`, `apps/web/tailwind.config.ts`, `apps/web/tsconfig.json`, and `apps/web/.env.example`
- [X] T004 [P] Configure Firebase Emulators and Firestore composite indexes for timelines and biomarker charts in `firebase/firebase.json` and `firebase/firestore.indexes.json`
- [X] T005 [P] Implement multi-tenant Firestore Security Rules enforcing `families/{familyId}` isolation and role matrix (`admin`, `editor`, `viewer`, `caregiver` standby) per `data-model.md §3` in `firebase/firestore.rules`
- [X] T006 [P] Implement private Firebase Storage Security Rules enforcing `families/{familyId}` membership and `Document.storagePath`, `Document.mimeType`, `Document.sizeBytes` constraints per `data-model.md §1.13` in `firebase/storage.rules`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Núcleo compartilhado `@saude-familiar/core`, catálogos pré-preenchidos, camada de repositórios dual (Firebase + Demo) e infraestrutura de tema/contexto Web.

**⚠️ CRITICAL**: Nenhuma User Story deve começar antes da conclusão desta fase.

- [X] T007 [P] Implement all pre-filled domain catalogs (`bloodTypes`, `relationships`, `sexOptions`, `birthTypes`, `medicalSpecialties`, `therapySpecialties`, `registryTypes`, `examTypes`, `defaultLabs`, `familyHistoryConditions`, `kinshipDegrees`) per `data-model.md §2` in `packages/core/src/catalogs/index.ts`
- [X] T008 [P] Implement `biomarkerCatalog` (~30 clinical biomarkers with Brazilian lab aliases), alias normalizer and `computeIsOutOfRange` helper enforcing `ExamResult.biomarkerCode` and `ExamResult.isOutOfRange` per `data-model.md §1.7` and `§2` in `packages/core/src/biomarkers/index.ts`
- [X] T009 Implement Zod schemas and TypeScript domain types for all 14 entities citing canonical field constraints from `data-model.md §1.1`–`§1.13` (`User.displayName`, `User.email`, `User.themePreference`, `Family.name`, `Family.members`, `Family.memberIds`, `Invite.code`, `Invite.role`, `Invite.expiresAt`, `Invite.revoked`, `Profile.profileType`, `Profile.name`, `Profile.birthDate`, `Profile.relationship`, `Profile.sex`, `Profile.bloodType`, `Profile.perinatalHistory`, `Profile.showPerinatalInSummary`, `Professional.category`, `Professional.name`, `Professional.specialty`, `Professional.registryType`, `Professional.rating`, `Lab.name`, `Lab.type`, `Exam.category`, `Exam.examDate`, `ExamResult.measuredAt`, `Medication.isActive`, `Medication.startDate`, `Vaccine.appliedDate`, `Vaccine.nextDoseDate`, `Appointment.startsAt`, `Appointment.status`, `SurgeryHospitalization.type`, `SurgeryHospitalization.startDate`, `FamilyHistory.conditionCode`, `FamilyHistory.kinshipDegree`, `Document.relatedCollection`, `Document.mimeType`, `Document.sizeBytes`, `AuditLog.action`) in `packages/core/src/schemas/index.ts`
- [X] T010 [P] Implement shared domain utilities (age calculation, 12+ perinatal archive suggestion helper per `data-model.md §1.4`, 30-day vaccine pending grouping per `data-model.md §1.9`, family history grouping and deduplication per `data-model.md §1.12`, and `ProfileExportBundle v1` serializer per `contracts/api-contracts.md §4`) in `packages/core/src/utils/index.ts`
- [X] T011 Define `HealthDataRepository` TypeScript interface per `contracts/api-contracts.md §3` in `packages/core/src/repositories/types.ts`
- [X] T012 [P] Create fictional non-sensitive Demo seed dataset (1 adult + 1 child with `PerinatalHistory`, exams/biomarkers, active/archived medications with `sideEffects`, pending/applied vaccines, doctors/therapists, labs, appointments, surgeries/hospitalizations, family history) in `packages/core/src/demo/seed.ts`
- [X] T013 [P] Implement `DemoHealthRepository` (`localStorage`-persisted, zero external credentials) fulfilling `HealthDataRepository` including `copyFamilyHistory`, `exportProfileBundle` and `deleteProfileCascade` in `packages/core/src/repositories/demo-repository.ts`
- [X] T014 [P] Implement `FirebaseHealthRepository` (Cloud Firestore with offline persistence + Firebase Storage upload/delete + `auditLogs` writer) fulfilling `HealthDataRepository` in `packages/core/src/repositories/firebase-repository.ts` and export barrel in `packages/core/src/index.ts`
- [X] T015 [P] Configure Firebase client SDK (Auth + Firestore persistent local cache + Storage) in `apps/web/src/lib/firebase-client.ts` and Firebase Admin SDK ID Token verifier in `apps/web/src/lib/firebase-admin.ts`
- [X] T016 [P] Implement `ThemeProvider` (light default + dark mode toggle) and `AppProvider` (Firebase Auth + Demo Mode toggle + active family/profile context + offline status banner) in `apps/web/src/lib/app-context.tsx`, `apps/web/src/app/globals.css`, and `apps/web/src/app/layout.tsx`

**Checkpoint**: Fundação pronta — `@saude-familiar/core`, regras Firebase e shell de contexto Web estão completos; implementação das User Stories pode começar.

---

## Phase 3: User Story 1 — Acesso, Núcleo Familiar e Perfis de Saúde (Priority: P1) 🎯 MVP

**Goal**: Permitir autenticação (Google/E-mail) ou entrada imediata em Modo Demonstração, gestão de núcleos familiares com convites seguros e cadastro completo de perfis `Criança` (com Dados Gestacionais/Perinatais + controle de arquivamento) e `Adulto`.

**Independent Test**: Entrar em Modo Demonstração (< 10s), criar/editar um perfil infantil com dados gestacionais/perinatais e opções pré-preenchidas (Tipo Sanguíneo, Parentesco, Sexo), alternar o controle *"Incluir dados gestacionais/perinatais no resumo e no Dossiê PDF"*, criar um núcleo familiar e gerar/validar um convite com papel `editor`/`viewer`.

### Tests for User Story 1

- [X] T017 [P] [US1] Write unit tests for Zod schemas, pre-filled catalogs, perinatal 12+ archive helper, `DemoHealthRepository` family/profile CRUD and cascade delete in `packages/core/tests/core-domain.test.ts`
- [X] T018 [P] [US1] Write contract tests for `POST /api/families/invite/accept` (valid acceptance, 401 unauthorized, 404 invalid code, 409 already used/member, 410 expired/revoked) in `apps/web/tests/invite-accept.test.ts`

### Implementation for User Story 1

- [X] T019 [P] [US1] Implement `POST /api/families/invite/accept` endpoint verifying Firebase ID Token and atomically updating `Family.members`, `Family.memberIds`, `User.familyIds` and `Invite.usedBy`/`Invite.usedAt` per `contracts/api-contracts.md §2` and `data-model.md §1.2`–`§1.3` in `apps/web/src/app/api/families/invite/accept/route.ts`
- [X] T020 [P] [US1] Build Login and Demo Mode entry page (Google Sign-In, Email/Password sign-in/sign-up, "Entrar no Modo Demonstração" button) in `apps/web/src/app/login/page.tsx`
- [X] T021 [US1] Build Family Nucleus & Invites management page (create/switch nuclei, manage members/roles while blocking removal/demotion of last `admin` per `data-model.md §1.2`, generate/copy/revoke invite links, accept invite code, and manage standardized Labs list) in `apps/web/src/app/(app)/familia/page.tsx`
- [X] T022 [US1] Build Full Health Profile page with pre-filled selects (`Profile.bloodType`, `Profile.relationship`, `Profile.sex`), allergies/chronic conditions tags, emergency contact, 2-block `Profile.perinatalHistory` (*Gestação/Pré-Natal* + *Parto e Nascimento*), `Profile.showPerinatalInSummary` toggle, 12+ gentle archive suggestion and collapsed *"Histórico Perinatal (Arquivado)"* view per `data-model.md §1.4` in `apps/web/src/app/(app)/perfil/page.tsx`

**Checkpoint**: User Story 1 (MVP de identidade, núcleos familiares e perfis) totalmente funcional e testável de forma independente.

---

## Phase 4: User Story 2 — Dashboard "Modo Consulta Rápida" e Navegação Acessível (Priority: P1)

**Goal**: Entregar a nova interface clara e ágil com seletor global de perfil no topo, menu lateral Desktop (4 grupos / 12 itens), barra inferior Mobile (5 itens com Dossiê em destaque), botão `+` (4 atalhos) e Dashboard em "Modo Consulta Rápida".

**Independent Test**: Alternar perfis no seletor do topo em < 5s, verificar atualização instantânea de alergias em alto contraste, medicações ativas, badge passivo de vacinas pendentes, resumo compacto de Histórico Familiar, alternância Claro/Escuro e navegação completa Desktop/Mobile.

### Implementation for User Story 2

- [X] T023 [P] [US2] Build `ProfileSwitcher` header component (1-tap horizontal profile avatars, Demo Mode banner badge, offline indicator and Light/Dark theme toggle) in `apps/web/src/components/layout/profile-switcher.tsx`
- [X] T024 [P] [US2] Build `AppShell` navigation layout implementing Desktop Sidebar (4 groups / 12 items per `FR-006a`), Mobile Bottom Nav (5 fixed items: Início, Exames, Remédios, Dossiê, Mais + structured *Mais* drawer per `FR-006b`) and Floating `+` Quick Action button (4 shortcuts: Novo Exame, Nova Consulta, Nova Medicação, Nova Vacina per `FR-006c`) in `apps/web/src/components/layout/app-shell.tsx`
- [X] T025 [US2] Wire protected/demo `(app)` layout with `AppShell`, `ProfileSwitcher` and route guards in `apps/web/src/app/(app)/layout.tsx`
- [X] T026 [US2] Build Dashboard "Modo Consulta Rápida" page (Fixed Clinical Summary Card with high-contrast allergies, blood type, chronic conditions & "Ver Ficha Completa", Active Medications strip, Passive Pending Vaccines badge, Recent Out-of-Range Biomarkers, Upcoming Appointments and clickable compact Family History summary in secondary area) in `apps/web/src/app/(app)/page.tsx`
- [X] T027 [P] [US2] Build reusable `ProfessionalSelect` (filtering `Professionals` with inline "+ Novo profissional" modal) and `LabSelect` (filtering `Labs` with inline "+ Novo laboratório" modal) per `data-model.md §1.5`–`§1.6` in `apps/web/src/components/selectors/entity-selectors.tsx`

**Checkpoint**: User Stories 1 e 2 funcionam juntas entregando a experiência completa de navegação e Modo Consulta Rápida.

---

## Phase 5: User Story 3 — Exames, Laudos Unificados, Extração Assistida de PDFs e Gráficos de Evolução (Priority: P1)

**Goal**: Unificar exames laboratoriais, imagem e laudos com tipo de exame e laboratório padronizados, upload privado individual e em lote, extração assistida via Gemini API com revisão manual obrigatória e gráficos temporais com faixa de referência.

**Independent Test**: Anexar um PDF de exame, aceitar o aviso de privacidade, conferir/editar biomarcadores na tela de revisão (ou lançar 100% manualmente), salvar vinculado a tipo/laboratório/médico e validar o ponto plotado no gráfico com faixa sombreada e filtros cruzados.

### Tests for User Story 3

- [X] T028 [P] [US3] Write unit tests for biomarker catalog alias normalization (`TSH Ultra-sensível` → `TSH`) and `isOutOfRange` boundary checks in `packages/core/tests/biomarkers.test.ts`
- [X] T029 [P] [US3] Write contract tests for `POST /api/exams/extract` (missing `privacyConsent`, 401 unauthorized, 413 >10 MB, invalid MIME, 422 unreadable PDF fallback and mocked Gemini JSON normalization) in `apps/web/tests/exam-extract.test.ts`

### Implementation for User Story 3

- [X] T030 [P] [US3] Implement `POST /api/exams/extract` endpoint with Firebase ID Token verification, `privacyConsent="true"` validation, 10 MB/MIME guard, Gemini 2.5 Flash structured JSON extraction (`@google/genai`), `biomarkerCatalog` normalization and `fallbackToManual` error responses per `contracts/api-contracts.md §1` in `apps/web/src/app/api/exams/extract/route.ts`
- [X] T031 [P] [US3] Build reusable `DocumentUploader` and `DocumentList` components validating `Document.sizeBytes` (<= 10 MB) and `Document.mimeType` (PDF/JPG/PNG/WebP) per `data-model.md §1.13` in `apps/web/src/components/documents/document-uploader.tsx`
- [X] T032 [P] [US3] Build `ExamExtractionReviewModal` with explicit privacy disclaimer consent toggle, editable exam metadata (`Exam.category`, `Exam.examTypeCode`, `LabSelect`, `ProfessionalSelect`, `Exam.examDate`), editable biomarkers table (`ExamResult.biomarkerCode`, `ExamResult.biomarkerStandardName`, `ExamResult.rawName`, `ExamResult.valueNumeric`, `ExamResult.valueText`, `ExamResult.unit`, `ExamResult.refMin`, `ExamResult.refMax`, `ExamResult.isOutOfRange`, `ExamResult.measuredAt` per `data-model.md §1.7`) and 100% manual entry path in `apps/web/src/components/exams/exam-extraction-review-modal.tsx`
- [X] T033 [P] [US3] Build `BiomarkerChart` component using Recharts (`LineChart` + shaded `ReferenceArea` for `refMin`..`refMax`, out-of-range point styling, handling numeric vs textual results, and cross-filters by biomarker, exam type and lab) in `apps/web/src/components/exams/biomarker-chart.tsx`
- [X] T034 [US3] Build unified Exams & Reports page (Tab 1: Files & chronological list with category/type/lab filters + Desktop Batch PDF upload queue capped at 10 files per batch processed sequentially with per-file error recovery; Tab 2: Biomarker Evolution Charts) in `apps/web/src/app/(app)/exames/page.tsx`

**Checkpoint**: Todo o núcleo P1 (US1 + US2 + US3) está completo e testável ponta a ponta.

---

## Phase 6: User Story 4 — Controle de Medicações e Carteira de Vacinação (Priority: P2)

**Goal**: Gerenciar medicações em *Em Uso* / *Histórico Completo* com vínculo ao médico prescritor e registro visível de reações adversas, além da Carteira de Vacinação agrupada em *Pendentes/Próximas* e *Aplicadas*.

**Independent Test**: Cadastrar uma medicação ativa vinculada a um médico com reação adversa anotada, encerrá-la para o histórico preservando o relato, e registrar vacinas pendentes/aplicadas confirmando o agrupamento e o badge no Dashboard.

### Implementation for User Story 4

- [X] T035 [P] [US4] Build Medications page with *Em Uso* / *Histórico Completo* tabs, `ProfessionalSelect` for `Medication.professionalId`, dedicated `Medication.sideEffects` section on cards, active/archived state toggle and `DocumentUploader` attachments per `data-model.md §1.8` in `apps/web/src/app/(app)/medicacoes/page.tsx`
- [X] T036 [P] [US4] Build Digital Vaccination Card page grouping *Pendentes/Próximas* (top) and *Aplicadas* (below) with `Vaccine.dose`, `Vaccine.appliedDate`, `Vaccine.nextDoseDate`, `Vaccine.lot`, `Vaccine.manufacturer`, `Vaccine.location` and proof attachments per `data-model.md §1.9` in `apps/web/src/app/(app)/vacinas/page.tsx`

**Checkpoint**: User Story 4 funcional e integrada aos indicadores passivos do Dashboard.

---

## Phase 7: User Story 5 — Diretório de Especialistas, Consultas, Cirurgias/Internações e Histórico Familiar (Priority: P2)

**Goal**: Centralizar Médicos e Terapeutas com especialidades pré-preenchidas, linha do tempo de Consultas, tela dedicada de Cirurgias e Internações e tela dedicada de Histórico Familiar agrupada por parentesco com cópia rápida entre perfis.

**Independent Test**: Cadastrar médico e terapeuta com especialidades pré-preenchidas, registrar consulta vinculada, registrar cirurgia/internação com médico e anexo, e cadastrar histórico familiar agrupado por parentesco testando o botão "Copiar histórico familiar de outro perfil".

### Implementation for User Story 5

- [X] T037 [P] [US5] Build Unified Specialists Directory page with category filter (*Todos / Médicos / Terapeutas*), pre-filled specialty select (`Professional.specialty`), council fields (`Professional.registryType`, `Professional.registryNumber`), WhatsApp/Phone quick buttons, `Professional.rating` and linked appointment history per `data-model.md §1.5` in `apps/web/src/app/(app)/especialistas/page.tsx`
- [X] T038 [P] [US5] Build Appointments timeline page with status filters (`Appointment.status`: scheduled/completed/canceled), `ProfessionalSelect` (`Appointment.professionalId`), reason, conduct summary and attachments per `data-model.md §1.10` in `apps/web/src/app/(app)/consultas/page.tsx`
- [X] T039 [P] [US5] Build dedicated Surgeries & Hospitalizations page supporting `SurgeryHospitalization.type` (`surgery` | `hospitalization`), `ProfessionalSelect`, hospital, dates, complications, summary and attachments per `data-model.md §1.11` in `apps/web/src/app/(app)/cirurgias-internacoes/page.tsx`
- [X] T040 [P] [US5] Build dedicated Family History page with pre-filled condition select (`FamilyHistory.conditionCode` + *Outra*), pre-filled `FamilyHistory.kinshipDegree` (maternal/paternal side), notes, grouped view by kinship and "Copiar histórico familiar de outro perfil" action with deduplication per `data-model.md §1.12` in `apps/web/src/app/(app)/historico-familiar/page.tsx`

**Checkpoint**: Todas as telas clínicas (US1–US5) completas e com vínculo universal de profissionais funcionando.

---

## Phase 8: User Story 6 — Exportação de Dossiê Clínico (PDF) e Privacidade/LGPD (Priority: P3)

**Goal**: Gerar Dossiê Clínico limpo em PDF para consultas médicas e oferecer central completa de Privacidade/LGPD (aviso não-diagnóstico, exportação JSON, trilha de auditoria e exclusão definitiva em cascata).

**Independent Test**: Baixar o Dossiê PDF em < 10s confirmando todas as seções (respeitando `showPerinatalInSummary` e agrupamento de Histórico Familiar), baixar o `ProfileExportBundle` JSON e testar exclusão em cascata com confirmação forte.

### Implementation for User Story 6

- [X] T041 [P] [US6] Implement `generateDossierPdf` using `jsPDF` compiling clinical summary, conditional perinatal block respecting `Profile.showPerinatalInSummary`, allergies, active meds, recent appointments, exams/biomarkers, vaccines, surgeries/hospitalizations, grouped Family History section and non-diagnostic disclaimer in `apps/web/src/components/pdf/dossier-pdf-generator.ts`
- [X] T042 [US6] Build Clinical Dossier preview and 1-click PDF download page in `apps/web/src/app/(app)/dossie/page.tsx`
- [X] T043 [US6] Build Privacy & LGPD page with organizational non-diagnostic notice, 1-click `ProfileExportBundle v1` JSON download (`contracts/api-contracts.md §4`), `AuditLog` history table (`data-model.md §1.13`) and strong-confirmation cascade profile deletion in `apps/web/src/app/(app)/privacidade/page.tsx`

**Checkpoint**: Todas as 6 User Stories da Fase 1 concluídas e testáveis de forma independente.

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Documentação operacional, revisão de acessibilidade/estados vazios e execução completa dos portões de qualidade.

- [X] T044 [P] Write complete operational guide (local Demo Mode, Firebase Auth/Firestore/Storage Blaze budget alert setup, Vercel Hobby deploy, Gemini API configuration) in `README.md`
- [X] T045 Review and refine empty states, loading states, keyboard accessibility, light/dark contrast and non-diagnostic disclaimers across all 12 routes in `apps/web/src/app/(app)/`
- [X] T046 Run full quality gate suite (`npm.cmd --workspace=@saude-familiar/core test`, `npm.cmd --workspace=@saude-familiar/web test`, `npm.cmd --workspace=@saude-familiar/web run build`) and validate all scenarios in `specs/001-fase-1-plataforma-web/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies
- **Phase 1 (Setup)** → bloqueia **Phase 2 (Foundational)**
- **Phase 2 (Foundational)** → bloqueia todas as User Stories (**Phases 3–8**)
- **Phase 3 (US1)** → base de login/família/perfis; **Phase 4 (US2)** adiciona `AppShell`, Dashboard e `ProfessionalSelect`/`LabSelect` (reutilizados por US3–US5)
- **Phases 5, 6, 7 (US3, US4, US5)** → podem rodar em paralelo após `T027` (`ProfessionalSelect`/`LabSelect`) e `T031` (`DocumentUploader`)
- **Phase 8 (US6)** → depende dos módulos clínicos (US1–US5) para compilar o Dossiê PDF completo
- **Phase 9 (Polish)** → depende de todas as histórias concluídas

### Parallel Opportunities
- **Phase 1:** `T003`, `T004`, `T005`, `T006` em paralelo após `T001`–`T002`
- **Phase 2:** `T007`, `T008`, `T010`, `T012`, `T015`, `T016` em paralelo; `T013` e `T014` em paralelo após `T011`
- **Phase 3 (US1):** `T017`, `T018`, `T019`, `T020` em paralelo
- **Phase 5 (US3):** `T028`, `T029`, `T030`, `T031`, `T032`, `T033` em paralelo antes da montagem final em `T034`
- **Phases 6 & 7 (US4 + US5):** `T035`, `T036`, `T037`, `T038`, `T039`, `T040` todas em arquivos independentes — totalmente paralelizáveis!

### Implementation Strategy
1. **MVP Imediato (Phases 1–4):** Monorepo + `@saude-familiar/core` + Firebase Rules + Login/Demo + Família + Perfis + Dashboard "Modo Consulta Rápida" + Navegação completa.
2. **Core Clínico Diferencial (Phase 5 — US3):** Exames/Laudos unificados + Extração Gemini IA + Gráficos de biomarcadores.
3. **Completude Clínica & LGPD (Phases 6–9 — US4, US5, US6 + Polish):** Medicações, Vacinas, Especialistas, Consultas, Cirurgias/Internações, Histórico Familiar, Dossiê PDF, Privacidade/LGPD e validação final.

---

## Phase 10: Convergence

**Purpose**: Fechar lacunas parciais identificadas na auditoria `/speckit-converge` entre o código atual e a especificação/modelo de dados da Fase 1.

- [X] T047 Read `?novo=1` query parameter in `apps/web/src/app/(app)/exames/page.tsx`, `apps/web/src/app/(app)/consultas/page.tsx`, `apps/web/src/app/(app)/medicacoes/page.tsx`, and `apps/web/src/app/(app)/vacinas/page.tsx` so the 4 Floating `+` Quick Actions automatically open their respective creation form/modal per `FR-006c` (partial)
- [X] T048 Add exam type cross-filter (`examTypeCode`) alongside biomarker and lab filters in `apps/web/src/components/exams/biomarker-chart.tsx` and pass `exams` from `apps/web/src/app/(app)/exames/page.tsx` per `FR-014` (partial)
- [X] T049 Support editing existing exams and their biomarkers by passing an `editingExam` and its `ExamResult[]` into `apps/web/src/components/exams/exam-extraction-review-modal.tsx` from `apps/web/src/app/(app)/exames/page.tsx` per `FR-013` (partial)
- [X] T050 Update `apps/web/src/lib/api/invite-accept.ts` (and corresponding test in `apps/web/tests/invite-accept.test.ts`) to also upsert `users/{uid}.familyIds` when accepting a family invite per `data-model.md §1.1` (partial)

---

## Phase 11: Manual QA Feedback & Refinements (Rodada 1 — 2026-12-24)

**Purpose**: Corrigir bugs visuais/funcionais e incorporar melhorias de usabilidade levantadas nos testes manuais de navegação (documentados em `spec.md > Clarifications > Session 2026-12-24`).

- [X] T051 [P] Update `packages/core/src/catalogs/index.ts` and `packages/core/src/schemas/index.ts` to add `dental` category + `CRO` in `REGISTRY_TYPES` + `DENTAL_SPECIALTIES` (`Professional.category`, `Professional.registryType`), `PAINEL_MULTIPLO` optional option in `EXAM_TYPES`, and `Medication.reason` per `data-model.md §1.5`, `§1.8` and `§2`
- [X] T052 [P] Enhance `apps/web/src/components/exams/biomarker-chart.tsx` to render explicit dashed `ReferenceLine` bounds (`Mín` and `Máx`) with labels and ensure Y-axis domain always encompasses `[refMin, refMax]` alongside the shaded `ReferenceArea` per `FR-014`
- [X] T053 [P] Fix `apps/web/src/components/exams/exam-extraction-review-modal.tsx` modal top clipping/viewport scroll (`items-start`, `max-h-[90vh]`), add explicit table column headers (`Biomarcador`, `Valor`, `Unidade`, `Ref. Mín`, `Ref. Máx`) with non-truncated widths, make `Tipo de Exame Padronizado` optional (`PAINEL_MULTIPLO`), and clarify the simulated Demo Mode AI banner per `FR-010`, `FR-012` and `FR-023`
- [X] T054 [P] Update `apps/web/src/app/(app)/medicacoes/page.tsx` to add discreet `reason` ("Motivo / Indicação") field displayed in the card subtitle (reserving the highlighted box strictly for Reações Adversas) and add full Edit support for existing medications per `FR-015` and `FR-023`
- [X] T055 [P] Implement `POST /api/vaccines/extract` (`apps/web/src/lib/api/vaccine-extract.ts` + `apps/web/src/app/api/vaccines/extract/route.ts`) with Firebase ID Token guard, `privacyConsent`, 10 MB/MIME check, Gemini 2.5 Flash extraction and contract tests in `apps/web/tests/vaccine-extract.test.ts` per `contracts/api-contracts.md §1b`
- [X] T056 Update `apps/web/src/app/(app)/vacinas/page.tsx` to add Vaccination Card photo/PDF import modal (with privacy consent, Demo simulator and multi-vaccine review/bulk save) and add full Edit support for existing vaccines per `FR-016` and `FR-023`
- [X] T057 [P] Update `apps/web/src/app/(app)/consultas/page.tsx` to add Edit support, rename "Resumo da Conduta / Anotações" label to "Anotações", and add 1-click export to **Google Calendar** and **`.ics` download (Outlook/Apple)** per `FR-017` and `FR-023`
- [X] T058 [P] Update `apps/web/src/app/(app)/cirurgias-internacoes/page.tsx` to add Edit support and convert `Complicações` and `Resumo de Alta` inputs to multiline `<textarea>` so pressing Enter inserts a newline instead of submitting the form per `FR-018` and `FR-023`
- [X] T059 [P] Fix `apps/web/src/app/(app)/perfil/page.tsx` so the "Resumo de Histórico Familiar" section is hidden when creating a new profile (`!editingId`) per `FR-018a`
- [X] T060 [P] Update `apps/web/src/app/(app)/historico-familiar/page.tsx` to add Edit support and render a custom text input whenever `Grau de Parentesco` is set to `Outro` per `FR-018` and `FR-023`
- [X] T061 [P] Update `apps/web/src/app/(app)/especialistas/page.tsx` and `apps/web/src/components/selectors/entity-selectors.tsx` to add Edit support, support the `Odontologia / Dentista` category (`CRO` + `DENTAL_SPECIALTIES`), and rename "Observações Pessoais" to "Observações" per `FR-008` and `FR-023`
- [X] T062 [P] Update `apps/web/src/components/layout/app-shell.tsx` to render the Floating `+` Quick Action button ONLY on the Dashboard (`pathname === "/"`), move **Laboratórios e Clínicas** out of `apps/web/src/app/(app)/familia/page.tsx` into a dedicated page `apps/web/src/app/(app)/laboratorios/page.tsx` listed under *Documentos e Conta* (Desktop) and *Mais* (Mobile) per `FR-006a`, `FR-006b` and `FR-006c`
