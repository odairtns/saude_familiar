---

description: "Actionable, dependency-ordered task list for Fase 2 — Aplicativo Móvel Android Integrado"
---

# Tasks: Fase 2 — Aplicativo Móvel Android Integrado

**Input**: Design documents from `/specs/002-fase-2-app-android/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/mobile-contracts.md`, `quickstart.md`

**Tests**: Testes unitários (Vitest) para o rastreador de sincronização/cache offline e para o gerador HTML do Dossiê PDF estão incluídos conforme os Portões de Qualidade da Constituição (`v1.0.0`).

**Organization**: Tarefas agrupadas por User Story (`US1`–`US5`) em ordem de prioridade (`P1` → `P2`).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode rodar em paralelo (arquivos distintos, sem dependência de tarefa incompleta)
- **[Story]**: User Story correspondente (`US1`..`US5`), presente apenas nas fases de User Story
- Todos os caminhos são relativos à raiz do repositório `Saude_Familiar/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Inicialização do workspace `@saude-familiar/mobile` (Expo SDK 52 + Expo Router) conectado ao `@saude-familiar/core` no monorepo existente.

- [X] T001 Initialize `@saude-familiar/mobile` package with Expo SDK 52, Expo Router, React Native SVG, AsyncStorage, NetInfo, DocumentPicker, ImagePicker, Print, Sharing, FileSystem, Linking, Lucide icons, Firebase and Vitest in `apps/mobile/package.json` and add mobile convenience scripts in root `package.json`
- [X] T002 [P] Configure Expo Android manifest (`app.json` with Android package `com.saudefamiliar.app`, camera/storage permissions, scheme `saudefamiliar`), free EAS preview APK profile in `apps/mobile/eas.json`, and environment template in `apps/mobile/.env.example`
- [X] T003 [P] Configure Metro bundler for monorepo `@saude-familiar/core` resolution (`.js` → `.ts` extension alias + `watchFolders`) in `apps/mobile/metro.config.js`, Babel config in `apps/mobile/babel.config.js`, TypeScript config in `apps/mobile/tsconfig.json`, and Vitest config in `apps/mobile/vitest.config.ts`
- [X] T004 [P] Add optional async persistence hook/serialization helpers to `DemoHealthRepository` in `packages/core/src/repositories/demo-repository.ts` so Android Demo Mode persists state in `AsyncStorage` without breaking Web `localStorage`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Tema claro/escuro mobile, inicialização Firebase React Native, engine de sincronização/cache offline, cliente autenticado das APIs da Fase 1 e `MobileAppProvider`.

**⚠️ CRITICAL**: Nenhuma User Story mobile deve começar antes da conclusão desta fase.

- [X] T005 [P] Implement Light (default) and Dark visual tokens aligned with Phase 1 palette (`#0D9488` teal primary, high-contrast allergy rose, amber pending badges) in `apps/mobile/src/lib/theme.ts`
- [X] T006 [P] Implement Firebase mobile client initialization (Auth with `AsyncStorage` persistence, Firestore and Storage) in `apps/mobile/src/lib/firebase-mobile.ts`
- [X] T007 [P] Implement `MobileSyncState` (`MobileSyncState.status`, `MobileSyncState.isConnected`, `MobileSyncState.lastSyncedAt`, `MobileSyncState.pendingWritesCount`, `MobileSyncState.lastError`) and `OfflineSnapshotCache` (`OfflineSnapshotCache.familyId`, `OfflineSnapshotCache.savedAt`) helpers per `data-model.md §2` and `contracts/mobile-contracts.md §2` in `apps/mobile/src/lib/sync-store.ts`
- [X] T008 [P] Implement authenticated HTTP client calling Phase 1 endpoints (`/api/exams/extract`, `/api/vaccines/extract`, `/api/families/invite/accept`) with `Authorization: Bearer` per `contracts/mobile-contracts.md §1` in `apps/mobile/src/lib/api-client.ts`
- [X] T009 Implement `MobileAppProvider` managing Firebase Auth, AsyncStorage-persisted Demo Mode, `NetInfo` connectivity tracking, `MobileSyncState`, `triggerSync()`, theme toggle, and active family/profile state in `apps/mobile/src/lib/mobile-context.tsx`
- [X] T010 Wire Expo Router root Stack layout with `SafeAreaProvider` and `MobileAppProvider` in `apps/mobile/app/_layout.tsx`

**Checkpoint**: Fundação mobile pronta — `@saude-familiar/core`, Firebase mobile, cache offline e contexto global operacionais.

---

## Phase 3: User Story 1 — Acesso Móvel, Modo Demonstração e Disponibilidade Offline (Priority: P1) 🎯 MVP

**Goal**: Permitir entrada imediata em Modo Demonstração (< 10s) ou login integrado à mesma conta Firebase da Web, com leitura offline em cache e selo clicável de sincronização no cabeçalho (`FR-002a`).

**Independent Test**: Abrir o app, entrar em Modo Demonstração, tocar no selo de sincronização no cabeçalho para inspecionar o painel de status (horário da última sincronização, contagem de pendências e botão *Sincronizar agora*) e validar que os dados persistem após reiniciar o app.

### Tests for User Story 1

- [X] T011 [P] [US1] Write unit tests for `MobileSyncState` status transitions (`synced`, `syncing`, `offline`, `demo`) and `OfflineSnapshotCache` serialization in `apps/mobile/tests/sync-store.test.ts`

### Implementation for User Story 1

- [X] T012 [P] [US1] Build mobile Login & Demo Mode entry screen (Email/Password sign-in/sign-up, "Entrar no Modo Demonstração" button, non-diagnostic disclaimer) in `apps/mobile/app/login.tsx`
- [X] T013 [US1] Build global `HeaderBar` component with 1-tap horizontal Profile Switcher, Light/Dark theme toggle, clickable Sync Status Badge (`Sincronizado` / `Sincronizando...` / `Offline` / `Modo Demo`) and Sync Detail Modal showing `lastSyncedAt`, `pendingWritesCount` and "Sincronizar agora" button per `FR-002a` and `contracts/mobile-contracts.md §2` in `apps/mobile/src/components/HeaderBar.tsx`

**Checkpoint**: User Story 1 (Acesso, Demo, Offline e Selo de Sincronização) completa e testável de forma independente.

---

## Phase 4: User Story 2 — Navegação Mobile Enxuta e Dashboard "Modo Consulta Rápida" (Priority: P1)

**Goal**: Entregar a barra inferior fixa com 5 abas (`Início`, `Exames`, `Remédios`, `Dossiê`, `Mais`), botão flutuante `+` exclusivo do Dashboard (4 atalhos), Dashboard "Modo Consulta Rápida" com pull-to-refresh e seletores móveis reutilizáveis de Profissionais e Laboratórios.

**Independent Test**: Alternar perfis no topo em < 5s, validar as 5 abas fixas, confirmar que o botão `+` só aparece em `Início`, testar os 4 atalhos e validar o cadastro rápido inline nos seletores de Profissional e Laboratório.

### Implementation for User Story 2

- [X] T014 [P] [US2] Build 5-tab Expo Router bottom navigation (`Início`, `Exames`, `Remédios`, `Dossiê`, `Mais`) with themed tab bar per `FR-004` in `apps/mobile/app/(tabs)/_layout.tsx`
- [X] T015 [P] [US2] Build `QuickActionFab` component rendered ONLY on the Dashboard (`Início`) offering the 4 essential shortcuts (Novo Exame, Nova Consulta, Nova Medicação, Nova Vacina) per `FR-005` in `apps/mobile/src/components/QuickActionFab.tsx`
- [X] T016 [P] [US2] Build reusable `MobileProfessionalSelect` (supporting `medical`, `therapy` and `dental`/`CRO` with inline quick-create modal) and `MobileLabSelect` (with inline quick-create modal) per `FR-013` in `apps/mobile/src/components/EntitySelectors.tsx`
- [X] T017 [US2] Build Dashboard "Modo Consulta Rápida" screen with `HeaderBar`, `RefreshControl` (pull-to-refresh), fixed Clinical Summary Card (high-contrast allergies, blood type, chronic conditions, "Ver Ficha Completa"), Active Medications, Passive Pending Vaccines badge, Out-of-Range Biomarkers, Upcoming Appointments, clickable Family History summary and `QuickActionFab` per `FR-006` in `apps/mobile/app/(tabs)/index.tsx`

**Checkpoint**: User Stories 1 e 2 operacionais — Modo Consulta Rápida completo no Android.

---

## Phase 5: User Story 3 — Exames, Câmera/PDF, Extração Assistida e Evolução de Biomarcadores (Priority: P1)

**Goal**: Permitir cadastro/edição de exames com captura de foto pela câmera ou PDF do dispositivo, extração assistida via `/api/exams/extract` (com aviso de privacidade e revisão obrigatória), abertura nativa de anexos e gráfico SVG de biomarcadores com limites `Mín`/`Máx` explícitos.

**Independent Test**: Abrir a aba Exames, selecionar um PDF ou imagem, confirmar o aviso de privacidade, revisar/editar biomarcadores (ou preencher manualmente), salvar e visualizar a evolução no gráfico SVG com linhas tracejadas `Mín`/`Máx` e filtros.

### Implementation for User Story 3

- [X] T018 [P] [US3] Build `MobileBiomarkerChart` using `react-native-svg` rendering temporal line, shaded reference band, explicit dashed `Mín`/`Máx` reference lines with labels, Y-axis encompassing limits, out-of-range red dots and biomarker/examType/lab filters per `FR-008` in `apps/mobile/src/components/MobileBiomarkerChart.tsx`
- [X] T019 [P] [US3] Build `ExamReviewModal` with camera/gallery (`expo-image-picker`) & PDF (`expo-document-picker`) capture, 10 MB/MIME check, explicit privacy consent, `/api/exams/extract` + Demo simulator, optional `PAINEL_MULTIPLO` exam type, `MobileProfessionalSelect`, `MobileLabSelect`, editable biomarkers (`Ref. Mín`/`Ref. Máx`) and edit-existing mode per `FR-008` in `apps/mobile/src/components/ExamReviewModal.tsx`
- [X] T020 [US3] Build Exams & Reports tab screen (Files & chronological list with category/type/lab filters, native attachment opening via `expo-linking`, Edit/Delete actions, pull-to-refresh, and Indicators tab hosting `MobileBiomarkerChart`) in `apps/mobile/app/(tabs)/exams.tsx`

**Checkpoint**: Todo o núcleo P1 mobile (`US1` + `US2` + `US3`) concluído.

---

## Phase 6: User Story 4 — Medicações, Vacinas (com Foto da Carteirinha) e Dossiê Compartilhável (Priority: P2)

**Goal**: Entregar gestão mobile de Medicações (com motivo discreto e edição), Carteira de Vacinação (com importação por foto da carteirinha e edição) e Dossiê Clínico em PDF com compartilhamento nativo Android (`expo-print` + `expo-sharing`).

**Independent Test**: Editar uma medicação com motivo discreto, testar importação de carteirinha de vacinação com revisão em lote e acionar "Compartilhar / Exportar PDF" na aba Dossiê.

### Tests for User Story 4

- [X] T021 [P] [US4] Write unit tests for `buildDossierHtml` verifying conditional perinatal block (`showPerinatalInSummary`), grouped Family History by kinship, discreet medication `reason` and mandatory non-diagnostic disclaimer in `apps/mobile/tests/dossier-html.test.ts`

### Implementation for User Story 4

- [X] T022 [P] [US4] Implement clean printable HTML template generator `buildDossierHtml` per `contracts/mobile-contracts.md §3` in `apps/mobile/src/lib/dossier-html.ts`
- [X] T023 [P] [US4] Build Medications tab screen (*Em Uso* / *Histórico*, discreet `reason` in card subtitle, dedicated Reações Adversas block, `MobileProfessionalSelect`, create/edit/toggle/delete and pull-to-refresh) per `FR-009` in `apps/mobile/app/(tabs)/medications.tsx`
- [X] T024 [P] [US4] Build Vaccination Card screen (*Pendentes/Próximas* + *Aplicadas*, create/edit/delete, and Vaccination Card camera/PDF import modal calling `/api/vaccines/extract` with privacy consent, Demo simulator and bulk review/save) per `FR-010` in `apps/mobile/app/more/vaccines.tsx`
- [X] T025 [US4] Build Clinical Dossier tab screen with clean preview and 1-tap native PDF export/share via `expo-print` + `expo-sharing` per `FR-011` in `apps/mobile/app/(tabs)/dossier.tsx`

**Checkpoint**: User Story 4 operacional com compartilhamento nativo Android.

---

## Phase 7: User Story 5 — Menu "Mais" Completo (Paridade dos 9 Módulos) (Priority: P2)

**Goal**: Garantir paridade funcional completa no Android para todos os 9 módulos acessíveis pela aba **Mais**.

**Independent Test**: Abrir a aba **Mais** e navegar por Consultas, Vacinas, Especialistas (ligação/WhatsApp + Odontologia), Cirurgias/Internações, Ficha do Perfil (perinatal + arquivamento 12+), Histórico Familiar ("Outro" + cópia entre irmãos), Laboratórios, Núcleo Familiar e Privacidade/LGPD (JSON share + exclusão em cascata).

### Implementation for User Story 5

- [X] T026 [P] [US5] Build "Mais" hub tab screen organizing navigation cards to all 9 complementary modules per `FR-004` in `apps/mobile/app/(tabs)/more.tsx`
- [X] T027 [P] [US5] Build Appointments screen with status filter, `MobileProfessionalSelect`, "Anotações" field, create/edit/delete and 1-tap Google Calendar export via `expo-linking` per `FR-012` in `apps/mobile/app/more/appointments.tsx`
- [X] T028 [P] [US5] Build Unified Specialists screen supporting `medical`, `therapy` and `dental`/`CRO`, pre-filled specialties, direct `tel:` and WhatsApp links, "Observações" label and create/edit/delete per `FR-012` in `apps/mobile/app/more/specialists.tsx`
- [X] T029 [P] [US5] Build Surgeries & Hospitalizations screen with multiline `Complicações` and `Resumo de Alta` inputs, `MobileProfessionalSelect` and create/edit/delete per `FR-012` in `apps/mobile/app/more/surgeries.tsx`
- [X] T030 [P] [US5] Build Full Profile screen with pre-filled `bloodType`, `relationship`, `sex`, 2-block `PerinatalHistory`, `showPerinatalInSummary` toggle + 12+ gentle archive suggestion, and hiding Family History summary when creating a new profile per `FR-012` in `apps/mobile/app/more/profile.tsx`
- [X] T031 [P] [US5] Build Family History screen grouped by kinship with pre-filled conditions, custom input when `kinshipDegree === "Outro"`, "Copiar histórico familiar de outro perfil" action and create/edit/delete per `FR-012` in `apps/mobile/app/more/family-history.tsx`
- [X] T032 [P] [US5] Build dedicated Labs & Clinics screen with "Carregar Sugestões Comuns" and full CRUD per `FR-012` in `apps/mobile/app/more/labs.tsx`
- [X] T033 [P] [US5] Build Family Nucleus screen for switching/creating nuclei, managing member roles (protecting last `admin`), generating/revoking invite codes and accepting invites via `/api/families/invite/accept` per `FR-012` in `apps/mobile/app/more/family.tsx`
- [X] T034 [P] [US5] Build Privacy & LGPD screen with non-diagnostic notice, native JSON export share (`expo-file-system` + `expo-sharing`), `auditLogs` list and strong-confirmation cascade profile deletion per `FR-012` and `FR-014` in `apps/mobile/app/more/privacy.tsx`

**Checkpoint**: Paridade completa Android ↔ Web atingida em todas as 5 User Stories da Fase 2.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Documentação operacional do Android (Expo Go, Emulador e EAS APK gratuito) e execução dos portões de qualidade.

- [X] T035 [P] Update `README.md` with Phase 2 Android setup, Expo Go QR testing, Android Emulator run command and free EAS Build APK generation instructions
- [X] T036 Run full quality gate suite (`npm.cmd install`, `npm.cmd --workspace=@saude-familiar/core test`, `npm.cmd --workspace=@saude-familiar/mobile test`, `npm.cmd --workspace=@saude-familiar/mobile run typecheck`, `npm.cmd --workspace=@saude-familiar/web test`) and validate `specs/002-fase-2-app-android/quickstart.md`

---

## Phase 9: Mobile QA Feedback & UX Refinements (Android Device Testing — Expo SDK 58)

**Purpose**: Correções de bugs reais e melhorias de usabilidade identificadas nos testes manuais em dispositivo Android (Samsung A55, Expo Go SDK 58).

- [X] T037 [P] Fix Android bottom navigation bar overlap by applying `useSafeAreaInsets().bottom` to the 5-tab bar in `apps/mobile/app/(tabs)/_layout.tsx` and bottom scroll padding in stacked `more/*` screens
- [X] T038 [P] Fix Clinical Dossier PDF sharing error (`ExpoSharing.shareAsync -> Not allowed to read file under given URL`) by copying generated PDF into `Paths.cache` via `expo-file-system` `File` API and adding native `Print.printAsync` fallback in `apps/mobile/app/(tabs)/dossier.tsx`
- [X] T039 [P] Build reusable native `MobileDatePickerField` (`date` and `datetime` modes using `@react-native-community/datetimepicker`, pt-BR formatting and optional clear action) in `apps/mobile/src/components/MobileDatePickerField.tsx`
- [X] T040 [P] Fix Medications screen so the edit/create form never stays unexpectedly open on tab entry, add Cancel button, explicit field labels, and `MobileDatePickerField` for start date in `apps/mobile/app/(tabs)/medications.tsx`
- [X] T041 [P] Upgrade Appointments screen with `MobileDatePickerField` (`datetime`), explicit Status selector (`Agendada` / `Realizada` / `Cancelada`) with Portuguese card badges, explicit field labels, and `.ics` calendar export (via `expo-file-system` + `expo-sharing`) alongside Google Calendar in `apps/mobile/app/more/appointments.tsx`
- [X] T042 [P] Add explicit field labels (including Perinatal `Idade Gestacional (semanas)` and `Peso ao Nascer (g)`) and `MobileDatePickerField` (`birthDate`) in `apps/mobile/app/more/profile.tsx`
- [X] T043 [P] Add explicit field labels across `apps/mobile/app/more/specialists.tsx`, `apps/mobile/app/more/vaccines.tsx` (with `MobileDatePickerField` for applied/next dose dates), `apps/mobile/app/more/surgeries.tsx` (with `MobileDatePickerField`), and `apps/mobile/src/components/ExamReviewModal.tsx` (with `MobileDatePickerField`)
- [X] T044 Re-run full verification (`core test`, `mobile test`, `mobile typecheck`, `web test`, `expo export --platform android --clear`) after all QA fixes
- [X] T045 Apply round-2 Android QA refinements: always-accessible collapsible Perinatal section on `profile.tsx` (also for adults), `Paths.document` PDF sharing + explicit "Salvar PDF" (`Print.printAsync`) button on `dossier.tsx`, and status filter chips (`Todas` / `Agendadas` / `Realizadas` / `Canceladas`) on `appointments.tsx`

---

## Phase 10: Convergence

**Purpose**: Fechar os 4 gaps parciais identificados pela auditoria `/speckit-converge` contra `spec.md`, `plan.md` e Constituição (`v1.0.0`).

- [X] T046 Expose `activeRole` and `canEdit` (`admin`/`editor`) in `apps/mobile/src/lib/mobile-context.tsx` and enforce read-only UI (hiding/disabling create, edit, delete and FAB actions with a clear read-only indicator when `activeRole === "viewer"`) across clinical screens per `FR-012` and `Edge Case: viewer` (partial)
- [X] T047 Complete the 2-block `PerinatalHistory` inputs (`BIRTH_TYPES` selector, `birthLengthCm`, `apgar1`, `apgar5`, `gestation.complications`, `birth.neonatalNotes`) in `apps/mobile/app/more/profile.tsx` per `US5/AC3` and `FR-012` (partial)
- [X] T048 Wire `OfflineSnapshotCache` persistence and offline fallback into `loadFamiliesAndProfiles` in `apps/mobile/src/lib/mobile-context.tsx` so cloud accounts gracefully read cached families/profiles when offline per `FR-002` and `US1/AC3` (partial)
- [X] T049 Add category/lab filter chips to the Exams list in `apps/mobile/app/(tabs)/exams.tsx` and category (`lab`/`imaging`/`report`) + `EXAM_TYPES` (`PAINEL_MULTIPLO`) selector in `apps/mobile/src/components/ExamReviewModal.tsx` per `FR-008` (partial)

---

## Dependencies & Execution Order

- **Phase 1 (Setup)** → bloqueia **Phase 2 (Foundational)**
- **Phase 2 (Foundational)** → bloqueia **Phases 3–7 (US1–US5)**
- **Phase 3 (US1)** + **Phase 4 (US2)** formam o MVP mobile navegável (`Login` + `HeaderBar` com selo de sincronização + 5 abas + Dashboard + Seletores)
- **Phases 5, 6, 7 (US3, US4, US5)** podem rodar amplamente em paralelo (`[P]`) após `T013` e `T016`
- **Phase 8 (Polish)** → após todas as histórias concluídas
