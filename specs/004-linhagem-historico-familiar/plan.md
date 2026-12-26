# Implementation Plan: Linhagem (Ramo Materno / Paterno) no Histórico Familiar

**Branch**: `004-linhagem-historico-familiar` | **Date**: 2026-12-26 | **Spec**: [spec.md](./spec.md)

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Adicionar o campo estruturado e retrocompatível `lineage` (`"maternal" | "paternal" | "direct"`) à entidade `FamilyHistoryItem` em `@saude-familiar/core`, acompanhado de catálogo padronizado (`FAMILY_LINEAGES`) e helpers puros de inferência, formatação sem redundância, agrupamento e deduplicação na cópia entre irmãos. Em seguida, expor o seletor de **Ramo da Família** (com pré-seleção inteligente por parentesco), selos visuais e barra de filtros por ramo na plataforma **Web** (`apps/web`) e no aplicativo **Android** (`apps/mobile`), propagando automaticamente a exibição limpa para o Dashboard e os Dossiês PDF (Web e Android).

## Technical Context

**Language/Version**: TypeScript 5.x (monorepo `npm workspaces`)

**Primary Dependencies**: `@saude-familiar/core` (Zod + Vitest), `@saude-familiar/web` (Next.js 15 + Tailwind CSS + jsPDF), `@saude-familiar/mobile` (Expo SDK 58 + React Native + `expo-print`)

**Storage**: Cloud Firestore (`families/{familyId}/familyHistory/{docId}`) + Demo `localStorage`/`AsyncStorage` — campo `lineage` opcional, 100% retrocompatível sem migração destrutiva

**Testing**: Vitest em `packages/core/tests/`, `apps/mobile/tests/` + `npm.cmd run verify:all` (8 portões)

**Target Platform**: Web (Desktop/Mobile) + Android (Expo SDK 58)

**Project Type**: Evolução vertical Core-First em monorepo existente

**Performance Goals**: Cadastro completo com ramo em < 15s (`SC-001`); zero impacto em tempo de carregamento

**Constraints**: 100% retrocompatível com registros legados sem `lineage`; sem textos redundantes (ex.: *"Avô Materno (Lado Materno)"*); escopo estritamente organizacional (sem cálculo de risco genético)

**Scale/Scope**: 1 extensão de schema + 4 helpers puros no `core` + atualização de 2 telas dedicadas (`historico-familiar` Web e `family-history` Mobile) + testes unitários

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio da Constituição (`v1.0.0`) | Status Pré-Design | Status Pós-Design | Evidência no Plano |
| :--- | :---: | :---: | :--- |
| **I. Privacidade, Segurança Multi-Tenant e LGPD** | PASS | PASS | Mantém isolamento `families/{familyId}`, sem alterar regras de acesso; `lineage` é incluído automaticamente na exportação portátil JSON. |
| **II. Escopo Estritamente Organizacional** | PASS | PASS | Campo puramente organizacional para anamnese médica; nenhum cálculo de risco hereditário ou diagnóstico é introduzido. |
| **III. Núcleo Compartilhado (Core-First)** | PASS | PASS | Schema Zod, catálogo `FAMILY_LINEAGES` e helpers (`inferFamilyLineage`, `resolveFamilyLineage`, `formatFamilyHistoryKinshipLabel`, `groupFamilyHistoryByKinship`, `deduplicateFamilyHistoryCopy`) ficam em `packages/core`, consumidos por Web e Android sem duplicação. |
| **IV. Padronização de Dados e Integridade Relacional** | PASS | PASS | Valores de linhagem padronizados via enum (`maternal`, `paternal`, `direct`) com rótulos em `pt-BR`. |
| **V. Ergonomia de Consulta Rápida e Interface Acessível** | PASS | PASS | Pré-seleção automática por parentesco reduz toques; selo e filtro por ramo aceleram a leitura durante consultas. |
| **VI. Stack Gratuita Sustentável e YAGNI** | PASS | PASS | Zero novas dependências ou custos; alteração cirúrgica e retrocompatível. |

## Project Structure

### Documentation (this feature)

```text
specs/004-linhagem-historico-familiar/
├── plan.md                        # Este arquivo (/speckit-plan)
├── research.md                    # Decisões de retrocompatibilidade, inferência e formatação sem redundância
├── data-model.md                  # Extensão de FamilyHistoryItem com campo lineage
├── quickstart.md                  # Cenários de validação automatizada e manual (Web + Android)
├── checklists/
│   └── requirements.md            # Checklist de qualidade (16/16 PASS)
└── tasks.md                       # Saída futura de /speckit-tasks
```

### Source Code (repository root)

```text
Saude_Familiar/
├── packages/core/
│   ├── src/
│   │   ├── catalogs/index.ts              # Novo catálogo FAMILY_LINEAGES e tipo FamilyLineage
│   │   ├── schemas/index.ts               # familyLineageSchema + campo opcional lineage em familyHistoryItemSchema
│   │   ├── utils/index.ts                 # inferFamilyLineage, resolveFamilyLineage, formatFamilyHistoryKinshipLabel, atualização de groupFamilyHistoryByKinship e deduplicateFamilyHistoryCopy
│   │   └── repositories/demo-seed.ts      # Seed demo com lineage explícito
│   └── tests/
│       └── core-domain.test.ts            # Testes unitários de inferência, formatação sem redundância, agrupamento e cópia entre irmãos
├── apps/web/
│   └── src/app/historico-familiar/
│       └── page.tsx                       # Seletor Ramo da Família (auto-preenchido), filtro por ramo e selo nos grupos/cards
└── apps/mobile/
    ├── app/more/
    │   └── family-history.tsx             # Seletor Ramo da Família (auto-preenchido), filtro por ramo, rótulos explícitos, guard canEdit e selo nos grupos/cards
    └── tests/
        └── dossier-html.test.ts           # Validação da exibição de linhagem sem redundância no Dossiê HTML/PDF
```

**Structure Decision**: Implementação 100% Core-First; como Dashboard (Web/Mobile) e Dossiê PDF (Web `dossier-pdf.ts` / Mobile `dossier-html.ts`) já consomem `groupFamilyHistoryByKinship` do `@saude-familiar/core`, a propagação de linhagem sem redundância ocorre automaticamente em todas as saídas.

## Complexity Tracking

Nenhuma violação à Constituição (`v1.0.0`); zero complexidade adicional desnecessária.
