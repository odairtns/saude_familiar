# Implementation Plan: Fase 2 — Aplicativo Móvel Android Integrado

**Branch**: `002-fase-2-app-android` | **Date**: 2026-12-24 | **Spec**: [spec.md](./spec.md)

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Construir o aplicativo Android nativo em **React Native + Expo (SDK 52) + Expo Router** dentro de `apps/mobile` no monorepo existente `Saude_Familiar`, reutilizando 100% do pacote compartilhado `@saude-familiar/core` (schemas Zod, catálogos pré-preenchidos, normalizador de biomarcadores, repositórios Firebase/Demo e utilitários), integrado às mesmas rotas seguras de API da Fase 1 (`/api/exams/extract`, `/api/vaccines/extract`, `/api/families/invite/accept`). O aplicativo entrega persistência offline com selo clicável de sincronização (`FR-002a`), tema claro padrão + modo escuro, barra inferior de 5 itens (`Início`, `Exames`, `Remédios`, `Dossiê`, `Mais`), botão `+` exclusivo do Dashboard, captura de câmera/PDF, gráfico SVG de biomarcadores com linhas de referência `Mín`/`Máx`, compartilhamento nativo de Dossiê em PDF (`expo-print` + `expo-sharing`) e paridade completa dos 9 módulos no menu **Mais**.

## Technical Context

**Language/Version**: TypeScript 5.x (estrito) sobre Node.js 20+ e React Native / Expo SDK 52

**Primary Dependencies**: `expo`, `expo-router`, `react-native`, `react-native-safe-area-context`, `react-native-screens`, `react-native-svg`, `@react-native-async-storage/async-storage`, `@react-native-community/netinfo`, `expo-document-picker`, `expo-image-picker`, `expo-print`, `expo-sharing`, `expo-file-system`, `expo-linking`, `lucide-react-native`, `firebase`, `@saude-familiar/core`

**Storage**: Cloud Firestore + Firebase Storage (mesmo projeto da Fase 1) + `AsyncStorage` (persistência de sessão Auth, cache offline para leitura em modo avião e armazenamento do Modo Demonstração)

**Testing**: Vitest (`apps/mobile/tests/` para lógica de sincronização, cache offline e gerador HTML do Dossiê), `tsc --noEmit` e validação de bundle Expo

**Target Platform**: Android (Expo Go para desenvolvimento imediato + `eas.json` configurado para gerar APK gratuito via EAS Build)

**Project Type**: Mobile app (`apps/mobile`) integrado ao monorepo `npm workspaces` (`packages/core` + `apps/web` + `firebase/`)

**Performance Goals**: Abertura em Modo Demonstração < 10s (`SC-002`), troca de perfil e leitura do Modo Consulta Rápida < 5s (`SC-001`), geração e compartilhamento do Dossiê PDF < 10s (`SC-005`)

**Constraints**: Stack 100% gratuita sustentável (Firebase + Vercel Hobby + Expo EAS Free Tier); sem chaves privadas no APK; paridade de dados com a Web; sem diagnóstico clínico (`FR-014`); sem push notifications/alarmes ou SUS/RNDS

**Scale/Scope**: 5 abas inferiores fixas + 9 telas no menu **Mais** + Login + modais de captura/revisão (Exames e Carteirinha de Vacinação) + painel de status de sincronização

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio da Constituição (`v1.0.0`) | Status Pré-Design | Status Pós-Design | Evidência no Plano |
| :--- | :---: | :---: | :--- |
| **I. Privacidade, Segurança Multi-Tenant e LGPD** | PASS | PASS | Reutiliza as mesmas regras `families/{familyId}` do Firebase, token `Bearer` nas APIs da Fase 1, exportação JSON via compartilhamento nativo e exclusão em cascata com confirmação forte. |
| **II. Escopo Estritamente Organizacional** | PASS | PASS | Aviso não-diagnóstico presente no Login, Privacidade e Dossiê PDF; captura de exames e vacinas exige consentimento explícito e revisão manual obrigatória com fluxo 100% manual. |
| **III. Núcleo Compartilhado (Core-First)** | PASS | PASS | `apps/mobile` importa diretamente `@saude-familiar/core` via Metro `watchFolders`, sem duplicar schemas, catálogos ou repositórios. |
| **IV. Padronização de Dados e Integridade Relacional** | PASS | PASS | Consome os catálogos pré-preenchidos (incluindo `dental`/`CRO`, `PAINEL_MULTIPLO`, `Medication.reason`) e implementa seletores móveis reutilizáveis de Profissionais e Laboratórios com criação inline. |
| **V. Ergonomia de Consulta Rápida e Interface Acessível** | PASS | PASS | Tema claro padrão + modo escuro, seletor de perfil no topo, selo clicável de sincronização, barra inferior de 5 itens com *Dossiê* em destaque e FAB `+` exclusivo da aba *Início*. |
| **VI. Stack Gratuita Sustentável e YAGNI** | PASS | PASS | Expo Go / EAS Free Tier + Firebase + APIs existentes na Vercel; fora do escopo preservado (sem push/alarmes, sem SUS/RNDS, sem UI `caregiver`). |

## Project Structure

### Documentation (this feature)

```text
specs/002-fase-2-app-android/
├── plan.md                        # Este arquivo (/speckit-plan)
├── research.md                    # Decisões técnicas Expo/Metro/Offline/PDF
├── data-model.md                  # Reuso das 14 entidades + MobileSyncState
├── quickstart.md                  # Guia de validação Android (Expo Go / APK)
├── contracts/
│   └── mobile-contracts.md        # Reuso das APIs Fase 1, SyncStatus e Dossiê HTML
├── checklists/
│   └── requirements.md            # Checklist de qualidade (16/16)
└── tasks.md                       # Saída futura de /speckit-tasks
```

### Source Code (repository root)

```text
Saude_Familiar/
├── packages/core/                 # Já implementado na Fase 1 (reutilizado integralmente)
├── apps/web/                      # Já implementado na Fase 1 (fornece as 3 rotas /api/*)
└── apps/mobile/
    ├── package.json               # @saude-familiar/mobile
    ├── app.json                   # Configuração Expo Android (permissões câmera/galeria, ícone, scheme)
    ├── eas.json                   # Perfis de build Android gratuito (preview APK + production AAB)
    ├── metro.config.js            # Resolução do monorepo (@saude-familiar/core + .js -> .ts)
    ├── tsconfig.json
    ├── vitest.config.ts
    ├── .env.example               # EXPO_PUBLIC_FIREBASE_* e EXPO_PUBLIC_API_BASE_URL
    ├── src/
    │   ├── lib/
    │   │   ├── theme.ts           # Tokens visuais Light (padrão) e Dark alinhados à Fase 1
    │   │   ├── firebase-mobile.ts # Inicialização Auth (AsyncStorage), Firestore e Storage
    │   │   ├── sync-store.ts      # Estado de sincronização (FR-002a) + cache offline AsyncStorage
    │   │   ├── mobile-context.tsx # MobileAppProvider (Auth, Demo AsyncStorage, Sync, Theme, Family/Profile)
    │   │   ├── api-client.ts      # Cliente autenticado para /api/exams/extract, /api/vaccines/extract e /api/families/invite/accept
    │   │   └── dossier-html.ts    # Gerador HTML limpo para Dossiê PDF (expo-print)
    │   └── components/
    │       ├── HeaderBar.tsx      # Seletor Global de Perfil + Selo Clicável de Sincronização + Modal de Status + Tema
    │       ├── QuickActionFab.tsx # Botão flutuante (+) exclusivo do Dashboard (4 atalhos)
    │       ├── EntitySelectors.tsx# MobileProfessionalSelect e MobileLabSelect (com cadastro rápido inline)
    │       ├── MobileBiomarkerChart.tsx # Gráfico SVG com faixa sombreada + linhas tracejadas Mín/Máx + filtros
    │       └── ExamReviewModal.tsx# Captura PDF/Câmera + Extração IA + Revisão obrigatória / Edição manual
    ├── app/
    │   ├── _layout.tsx            # Root Expo Router Stack + MobileAppProvider
    │   ├── login.tsx              # Login E-mail/Senha + Modo Demonstração
    │   ├── (tabs)/
    │   │   ├── _layout.tsx        # Barra inferior fixa com 5 abas: Início, Exames, Remédios, Dossiê, Mais
    │   │   ├── index.tsx          # Dashboard "Modo Consulta Rápida" + QuickActionFab
    │   │   ├── exams.tsx          # Exames e Laudos + Indicadores (Gráfico SVG) + Revisão/Edição
    │   │   ├── medications.tsx    # Medicações (Em Uso/Histórico + Motivo discreto + Reações + Edição)
    │   │   ├── dossier.tsx        # Prévia do Dossiê + Compartilhar/Exportar PDF nativo
    │   │   └── more.tsx           # Menu "Mais" com acesso aos 9 módulos complementares
    │   └── more/
    │       ├── appointments.tsx   # Consultas (Anotações + Edição + Google Calendar)
    │       ├── vaccines.tsx       # Carteira de Vacinação + Importação por Foto/PDF + Edição
    │       ├── specialists.tsx    # Especialistas (Médicos, Terapeutas, Odontologia/CRO + Ligar/WhatsApp + Edição)
    │       ├── surgeries.tsx      # Cirurgias e Internações (multilinha + Edição)
    │       ├── profile.tsx        # Ficha Completa + Dados Gestacionais/Perinatais + Arquivamento 12+
    │       ├── family-history.tsx # Histórico Familiar agrupado + "Outro" + Cópia entre perfis + Edição
    │       ├── labs.tsx           # Laboratórios e Clínicas padronizados (CRUD + sugestões)
    │       ├── family.tsx         # Núcleo Familiar (membros, papéis, gerar/aceitar convites)
    │       └── privacy.tsx        # Privacidade/LGPD (Exportar JSON nativo + Auditoria + Exclusão em cascata)
    └── tests/
        ├── sync-store.test.ts     # Testes de transição de estado de sincronização e cache offline
        └── dossier-html.test.ts   # Testes do Dossiê HTML (perinatal condicional, Histórico Familiar agrupado, aviso)
```

**Structure Decision**: Pacote `apps/mobile` integrado ao monorepo `npm workspaces`, consumindo `@saude-familiar/core` sem duplicação e conectando-se às mesmas rotas `/api/*` e ao mesmo projeto Firebase da Fase 1.

## Complexity Tracking

Nenhuma violação à Constituição (`v1.0.0`) foi identificada; todas as decisões respeitam os princípios I–VI.
