# Implementation Plan: Fase 1 — Plataforma Web Completa e Núcleo de Saúde Familiar

**Branch**: `001-fase-1-plataforma-web` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Construir a fundação completa da **Fase 1** do **Saúde Familiar V2** em monorepo TypeScript (`npm workspaces`): o pacote compartilhado `@saude-familiar/core` (schemas Zod, catálogos pré-preenchidos, normalizador de biomarcadores, repositórios Firebase + Modo Demonstração e exportação LGPD), as regras de segurança multi-tenant do **Firebase** (`Firestore` + `Storage`), e a aplicação Web responsiva **Next.js (App Router)** com tema claro/escuro, navegação enxuta definida na especificação, extração assistida de PDFs via **Gemini API** (com aviso de privacidade e revisão manual obrigatória), gráficos de biomarcadores com faixa de referência (**Recharts**), Dossiê Clínico em PDF (**jsPDF**) e gestão de convites familiares.

## Technical Context

**Language/Version**: TypeScript 5.x (estrito) sobre Node.js 20+ (validado em `v26.4.0` no Windows)

**Primary Dependencies**: Next.js 15 (App Router), React 19, Tailwind CSS, `lucide-react`, `recharts`, `zod`, `firebase` (client SDK com cache offline), `firebase-admin` (API Routes), `@google/genai` (Gemini 2.5 Flash), `jspdf`

**Storage**: Cloud Firestore (multi-tenant `families/{familyId}/...` com persistência offline), Firebase Storage (bucket privado com limite 10 MB e tipos seguros) e `localStorage` no Modo Demonstração

**Testing**: Vitest (`packages/core` e `apps/web`), `tsc --noEmit` e `next build`

**Target Platform**: Web Desktop & Mobile responsivo (hospedagem gratuita Vercel Hobby); `packages/core` e APIs prontos para consumo pelo app Android Expo na Fase 2

**Project Type**: Monorepo (`packages/core` + `apps/web` + `firebase/`, com `apps/mobile` planejado para Fase 2)

**Performance Goals**: Abertura do Modo Demonstração < 10s (`SC-002`), troca de perfil e leitura do Modo Consulta Rápida < 5s (`SC-001`), geração de Dossiê PDF < 10s (`SC-005`), fluxo completo de exame com revisão < 2 min (`SC-003`)

**Constraints**: Stack 100% gratuita sustentável (Firebase Spark/Blaze 5 GB grátis com alerta, Vercel Hobby, Gemini API free tier); zero hibernação por inatividade (`SC-007`); sem diagnóstico clínico (`FR-022`); isolamento estrito por `familyId` (`FR-021`); chaves privadas nunca expostas no cliente

**Scale/Scope**: 14 entidades de domínio, 12 telas/módulos organizados em 4 grupos no Desktop e 5 itens fixos no Mobile, 2 rotas seguras de API (`/api/exams/extract` e `/api/families/invite/accept`)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio da Constituição (`v1.0.0`) | Status Pré-Design | Status Pós-Design | Evidência no Plano |
| :--- | :---: | :---: | :--- |
| **I. Privacidade, Segurança Multi-Tenant e LGPD** | PASS | PASS | Isolamento sob `families/{familyId}`, `firestore.rules` e `storage.rules` por papel (`admin`/`editor`/`viewer`/`caregiver` standby), limite 10 MB, `auditLogs`, exportação JSON (`ProfileExportBundle`) e exclusão em cascata com confirmação forte. |
| **II. Escopo Estritamente Organizacional** | PASS | PASS | Aviso não-diagnóstico em Privacidade/Dossiê; `POST /api/exams/extract` exige `privacyConsent="true"`, nunca grava automaticamente e passa por revisão manual obrigatória com alternativa 100% manual. |
| **III. Núcleo Compartilhado (Core-First)** | PASS | PASS | Toda regra de negócio, schemas Zod, catálogos, normalizador e interface `HealthDataRepository` residem em `packages/core`, reutilizáveis na Fase 2 (Expo Android). |
| **IV. Padronização de Dados e Integridade Relacional** | PASS | PASS | Catálogos completos em `packages/core/src/catalogs/`, coleção `labs` padronizada e componentes reutilizáveis `ProfessionalSelect` + `LabSelect` (com criação rápida inline) em todas as telas clínicas. |
| **V. Ergonomia de Consulta Rápida e Interface Acessível** | PASS | PASS | Tema claro padrão + modo escuro, seletor global no topo, Dashboard "Modo Consulta Rápida", menu Desktop (4 grupos / 12 itens), barra Mobile (5 itens com Dossiê em destaque) e FAB `+` com 4 atalhos. |
| **VI. Stack Gratuita Sustentável e YAGNI** | PASS | PASS | Firebase + Vercel Hobby + Gemini API free tier; fora do escopo mantidos intactos (sem SUS/RNDS, sem push/alarmes, sem UI `caregiver`, sem migração V1). |

## Project Structure

### Documentation (this feature)

```text
specs/001-fase-1-plataforma-web/
├── plan.md              # Este arquivo (/speckit-plan)
├── research.md          # Decisões técnicas e alternativas avaliadas
├── data-model.md        # Modelo Firestore, catálogos e matriz de segurança
├── quickstart.md        # Guia de validação ponta a ponta
├── contracts/
│   └── api-contracts.md # Contratos HTTP, HealthDataRepository e JSON LGPD
├── checklists/
│   └── requirements.md  # Checklist de qualidade da especificação (16/16)
└── tasks.md             # Saída futura de /speckit-tasks
```

### Source Code (repository root)

```text
Saude_Familiar/
├── package.json                               # npm workspaces (packages/*, apps/*)
├── tsconfig.base.json                         # Configuração TypeScript estrita compartilhada
├── .gitignore
├── README.md                                  # Instruções de setup, Firebase, Vercel e uso
├── firebase/
│   ├── firebase.json                          # Emulators, Firestore e Storage
│   ├── firestore.rules                        # Regras multi-tenant por familyId e role
│   ├── firestore.indexes.json                 # Índices compostos para timelines e gráficos
│   └── storage.rules                          # Bucket privado por família (10 MB, PDF/imagem)
├── packages/
│   └── core/
│       ├── package.json                       # @saude-familiar/core
│       ├── tsconfig.json
│       ├── vitest.config.ts
│       ├── src/
│       │   ├── index.ts
│       │   ├── schemas/                       # Schemas Zod + tipos TS das 14 entidades
│       │   ├── catalogs/                      # Catálogos pré-preenchidos (sangue, sexo, especialidades, exames, labs, hist. familiar)
│       │   ├── biomarkers/                    # Catálogo padrão + normalizador + cálculo isOutOfRange
│       │   ├── repositories/
│       │   │   ├── types.ts                   # Interface HealthDataRepository
│       │   │   ├── firebase-repository.ts     # Implementação Cloud Firestore + Storage
│       │   │   └── demo-repository.ts         # Implementação local com dados fictícios
│       │   ├── demo/
│       │   │   └── seed.ts                    # Família fictícia (adulto + criança com dados gestacionais/perinatais)
│       │   └── utils/                         # Idade, agrupamento vacinas/histórico familiar, export JSON
│       └── tests/                             # Testes unitários Vitest
└── apps/
    └── web/
        ├── package.json                       # @saude-familiar/web (Next.js App Router)
        ├── next.config.ts
        ├── tailwind.config.ts
        ├── .env.example
        ├── src/
        │   ├── app/
        │   │   ├── layout.tsx                 # ThemeProvider (light default / dark) + AppProvider
        │   │   ├── login/page.tsx             # Login Google + E-mail/Senha + Modo Demonstração
        │   │   ├── (app)/
        │   │   │   ├── layout.tsx             # Seletor Global de Perfil + Sidebar 4 grupos + Mobile 5 abas + FAB (+)
        │   │   │   ├── page.tsx               # Dashboard ("Modo Consulta Rápida")
        │   │   │   ├── perfil/page.tsx        # Ficha Completa + Dados Gestacionais/Perinatais (com toggle de arquivamento)
        │   │   │   ├── exames/page.tsx        # Aba Arquivos + Aba Gráficos (Recharts) + Upload Individual/Lote + Revisão IA
        │   │   │   ├── medicacoes/page.tsx    # Em Uso / Histórico + Prescritor + Reações Adversas
        │   │   │   ├── vacinas/page.tsx       # Carteira Digital (Pendentes/Próximas + Aplicadas) + Anexos
        │   │   │   ├── consultas/page.tsx     # Linha do Tempo + Agendamentos + Vínculo Especialista
        │   │   │   ├── especialistas/page.tsx # Diretório Unificado (Médicos + Terapeutas) + WhatsApp + Histórico
        │   │   │   ├── cirurgias-internacoes/page.tsx # Tela dedicada unificada + médico + anexos
        │   │   │   ├── historico-familiar/page.tsx    # Tela dedicada agrupada por parentesco + "Copiar de outro perfil"
        │   │   │   ├── dossie/page.tsx        # Prévia limpa + Exportação PDF (jsPDF)
        │   │   │   ├── laboratorios/page.tsx  # Tela dedicada de Laboratórios e Clínicas padronizados
        │   │   │   ├── familia/page.tsx       # Núcleos + Membros/Papéis + Convites
        │   │   │   └── privacidade/page.tsx   # LGPD: Aviso + Exportar JSON + Auditoria + Excluir Perfil em Cascata
        │   │   └── api/
        │   │       ├── exams/extract/route.ts         # Extração de exames via Gemini 2.5 Flash
        │   │       ├── vaccines/extract/route.ts      # Importação de carteirinha de vacinação via Gemini 2.5 Flash
        │   │       └── families/invite/accept/route.ts # Aceite seguro de convite via Firebase Admin
        │   ├── components/
        │   │   ├── layout/                    # AppShell, ProfileSwitcher, DesktopSidebar, MobileBottomNav, QuickActionFab
        │   │   ├── selectors/                 # ProfessionalSelect (+ inline create), LabSelect (+ inline create)
        │   │   ├── exams/                     # BiomarkerChart, ExamExtractionReviewModal, BatchUploader
        │   │   ├── documents/                 # DocumentUploader, DocumentList
        │   │   └── pdf/                       # DossierPdfGenerator (jsPDF)
        │   └── lib/                           # Firebase client/admin init, AuthContext, DemoContext
        └── tests/                             # Testes das API Routes e fluxos críticos
```

**Structure Decision**: Monorepo `npm workspaces` com `packages/core` isolando 100% do domínio/catálogos/repositórios e `apps/web` (Next.js) concentrando a interface responsiva da Fase 1 e as 2 rotas seguras de API que também servirão ao `apps/mobile` na Fase 2.

## Complexity Tracking

Nenhuma violação à Constituição (`v1.0.0`) foi identificada; todas as escolhas seguem diretamente os princípios I–VI.
