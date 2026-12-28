# Implementation Plan: Correções de Exames, Extração IA (Laudos Evolutivos e Completos), Laboratórios Globais, Núcleo Padrão e Dossiê

**Branch**: `006-correcoes-exames-ia-nucleos-labs` | **Date**: 2026-12-28 | **Spec**: [spec.md](./spec.md)  
**Input**: Feature specification from `specs/006-correcoes-exames-ia-nucleos-labs/spec.md` (6 pontos de testes reais + 3 PDFs reais: 2 Laudos Evolutivos e 1 Laudo Completo Delboni/Salomão Zoppi/DASA).

## Summary

Corrigir os 6 pontos identificados nos testes reais com dados de laboratório:
1. **Cadastro inline de laboratório e profissional (`entity-selectors.tsx`)**: eliminar `<form>` aninhado inválido que causava erro ao cadastrar laboratório dentro do modal de exame.
2. **Upload de vários arquivos (`/exames`, `ExamExtractionReviewModal`)**: suportar múltiplos anexos no mesmo exame (`multiple`) e tornar o fluxo `Upload em Lote (até 10)` contínuo (`Arquivo 1 de N`, avanço automático ao salvar sem fechar o modal, botão `Pular`).
3. **Extração IA robusta para Laudos Evolutivos e Laudos Completos (`/api/exams/extract`, `exam-extract.ts`, `ExamExtractionReviewModal`)**: adicionar `maxDuration = 60`, `maxOutputTokens: 8192`, fallback de modelos Gemini, prompt brasileiro especializado em Laudos Evolutivos (múltiplas datas por coluna via `measuredAt`) e Laudos Completos multipágina (DASA/Delboni/Salomão Zoppi), parsing JSON resiliente, logs diagnósticos e classificação honesta de erros (eliminando falso "arquivo ilegível ou protegido por senha").
4. **Núcleo familiar padrão persistente (`app-context.tsx`, `mobile-context.tsx`, `familia/page.tsx`, `more/family.tsx`, repositórios)**: persistir `defaultFamilyId` em `users/{uid}` + cache local com botão explícito `Definir como padrão` em `/familia` (Web e Android).
5. **Laboratórios e clínicas globais (`globalLabs`, `firestore.rules`, repositórios, `/laboratorios`)**: mover o cadastro de laboratórios para coleção global `globalLabs` (mantendo mesclagem retrocompatível com `families/{familyId}/labs` legados), compartilhando o diretório entre todos os núcleos.
6. **Marcar/Desmarcar todos no Dossiê (`/dossie`, `(tabs)/dossier.tsx`)**: adicionar botão alternável `Marcar todos` / `Desmarcar todos` no seletor de blocos da Web e do Android.

## Technical Context

**Language/Version**: TypeScript 5.x (strict) sobre Node.js 20+ (`npm workspaces`)  
**Primary Dependencies**: Next.js 15 (App Router), React 19, Tailwind CSS 3, `@google/genai` (Gemini API), Zod, Firebase JS SDK, Expo / React Native (`apps/mobile`)  
**Storage**: Cloud Firestore (`users/{uid}`, `globalLabs/{labId}`, `families/{familyId}/...`), Firebase Storage privado, `localStorage` / `AsyncStorage`  
**Testing**: Vitest (`npm run test:core`, `npm run test:web`, `npm run test:mobile`) e `npm run typecheck`  
**Target Platform**: Web Responsiva (Vercel Hobby) + Android (`apps/mobile` Expo) via `@saude-familiar/core`  
**Project Type**: Monorepo TypeScript (`packages/core`, `apps/web`, `apps/mobile`, `firebase`)  
**Performance Goals**: Extração IA de PDFs de até 7 páginas/10 MB dentro de `maxDuration = 60s` sem truncamento JSON; seleção do núcleo padrão imediata na hidratação sem troca visual  
**Constraints**: Stack 100% gratuita (Gemini free tier, Vercel Hobby, Firebase Spark/Blaze free quota); conferência manual obrigatória antes de salvar dados extraídos por IA; zero dados clínicos em coleções globais (`globalLabs` armazena apenas nomes/endereços de laboratórios)  
**Scale/Scope**: 6 entregas verticais cobrindo `packages/core`, `firebase/firestore.rules`, `apps/web` e `apps/mobile`

## Constitution Check

*GATE: Evaluated before Phase 0 and re-checked after Phase 1 design.*

| Princípio | Status | Verificação |
| :--- | :---: | :--- |
| **I. Privacidade, Segurança Multi-Tenant e LGPD** | PASS | Todos os dados clínicos e documentos continuam isolados em `families/{familyId}`. `globalLabs` contém exclusivamente metadados públicos/cadastrais de laboratórios/clínicas (sem qualquer dado de paciente), protegido por `isSignedIn()` em `firestore.rules`. |
| **II. Escopo Estritamente Organizacional** | PASS | Prompt da extração IA reforça explicitamente "NÃO faça diagnóstico médico nem recomendações clínicas"; mantém checkbox de consentimento obrigatório, revisão manual e fluxo 100% manual equivalente. |
| **III. Core-First e Paridade Web + Android** | PASS | `defaultFamilyId`, `globalLabs`, `ExtractedBiomarkerSuggestion.measuredAt`, `documentKind` e `suggestedProfessionalName` ficam em `packages/core`, consumidos por `apps/web` e `apps/mobile`. |
| **IV. Padronização de Dados e Integridade Relacional** | PASS | Laboratórios globais + cadastro inline sem erro reforçam o vínculo padronizado `labId`/`labName` nos exames e gráficos comparativos. |
| **V. Ergonomia de Consulta Rápida e Interface Acessível** | PASS | Núcleo padrão evita troca inesperada ao recarregar; `Marcar/Desmarcar todos` agiliza o Dossiê PDF; upload em lote contínuo elimina atrito com múltiplos exames. |
| **VI. Stack Gratuita Sustentável e YAGNI** | PASS | Zero serviços pagos adicionados; fallback de modelos Gemini dentro do free tier. |

**Post-Design Re-Check**: PASS em todos os 6 princípios.

## Project Structure

### Documentation (this feature)

```text
specs/006-correcoes-exames-ia-nucleos-labs/
├── spec.md                              # Especificação dos 6 requisitos + 3 PDFs reais
├── plan.md                              # Este arquivo (/speckit-plan)
├── research.md                          # Diagnóstico de causa raiz e decisões (Phase 0)
├── data-model.md                        # Extensões de UserProfile, Lab e ExamExtractionResponse (Phase 1)
├── quickstart.md                        # Cenários de validação automatizada e manual (Phase 1)
├── contracts/
│   └── api-and-repository.md            # Contrato de /api/exams/extract, Repository e firestore.rules
└── tasks.md                             # Gerado posteriormente por /speckit-tasks
```

### Source Code (repository root)

```text
firebase/
└── firestore.rules                      # Regra match /globalLabs/{labId}

packages/core/
├── src/
│   ├── schemas/index.ts                 # UserProfile.defaultFamilyId, Lab.scope/createdBy, ExtractedBiomarkerSuggestion.measuredAt, ExamExtractionResponse.documentKind/suggestedProfessionalName
│   └── repositories/
│       ├── types.ts                     # getDefaultFamilyId, setDefaultFamilyId
│       ├── demo-repository.ts           # globalLabs compartilhado + defaultFamilyId
│       └── firebase-repository.ts       # globalLabs/{id} (mesclado com legado) + users/{uid}.defaultFamilyId
└── tests/                               # Testes unitários para globalLabs e defaultFamilyId

apps/web/
├── src/
│   ├── app/
│   │   ├── api/exams/extract/route.ts   # export const maxDuration = 60
│   │   └── (app)/
│   │       ├── exames/page.tsx          # Fluxo contínuo de Upload em Lote (batchInfo + avanço automático)
│   │       ├── familia/page.tsx         # Botão "Definir como padrão" + badge "Núcleo Padrão"
│   │       ├── laboratorios/page.tsx    # Indicação de catálogo global compartilhado
│   │       └── dossie/page.tsx          # Botão "Marcar todos" / "Desmarcar todos"
│   ├── components/
│   │   ├── selectors/entity-selectors.tsx # Remover <form> aninhado em LabSelect e ProfessionalSelect
│   │   └── exams/exam-extraction-review-modal.tsx # Múltiplos anexos, progresso de lote, coluna measuredAt por biomarcador, auto-match de lab
│   └── lib/
│       ├── app-context.tsx              # Persistência e leitura de defaultFamilyId (users/{uid} + localStorage)
│       └── api/exam-extract.ts          # Fallback de modelos Gemini, maxOutputTokens 8192, prompt Laudo Evolutivo/Completo, parsing JSON resiliente, erros honestos
└── tests/
    └── exam-extract.test.ts             # Testes com cenários reais de Laudo Evolutivo, Laudo Completo e erros diferenciados

apps/mobile/
├── src/lib/mobile-context.tsx           # Persistência de defaultFamilyId (users/{uid} + AsyncStorage)
└── app/
    ├── more/family.tsx                  # Botão "Definir como padrão"
    └── (tabs)/dossier.tsx               # Botão "Marcar todos" / "Desmarcar todos"
```

**Structure Decision**: Manter a estrutura do monorepo (`packages/core`, `firebase`, `apps/web`, `apps/mobile`) garantindo paridade e retrocompatibilidade completa.

## Complexity Tracking

Nenhuma violação à Constituição foi identificada.
