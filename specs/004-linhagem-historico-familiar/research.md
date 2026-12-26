# Research & Technical Decisions: Linhagem (Ramo Materno / Paterno) no Histórico Familiar

**Feature**: `004-linhagem-historico-familiar` | **Date**: 2026-12-26

## 1. Modelo de Dados Retrocompatível (`lineage` opcional)

- **Decision**: Adicionar `lineage: z.enum(["maternal", "paternal", "direct"]).optional()` ao `familyHistoryItemSchema` em `packages/core/src/schemas/index.ts`.
- **Rationale**: Registros já persistidos no Firestore ou `localStorage`/`AsyncStorage` antes desta atualização não possuem a propriedade `lineage`. Tornando-a opcional no schema e resolvendo via `resolveFamilyLineage(item)` em tempo de leitura, garantimos 100% de retrocompatibilidade sem necessidade de script de migração.
- **Alternatives considered**: Tornar `lineage` obrigatório no schema (rejeitado por quebrar leitura de documentos legados sem migração prévia).

## 2. Inferência Automática e Formatação sem Redundância

- **Decision**: Implementar 3 helpers puros em `packages/core/src/utils/index.ts`:
  - `inferFamilyLineage(kinshipDegree)`: retorna `"maternal"` se contém `"mãe"`/`"mae"`/`"matern"`, `"paternal"` se contém `"pai"`/`"patern"`, caso contrário `"direct"`.
  - `resolveFamilyLineage(item)`: usa `item.lineage` se definido; caso contrário, `inferFamilyLineage(item.kinshipDegree)`.
  - `formatFamilyHistoryKinshipLabel(item)`: se `kinshipDegree` já menciona explicitamente `"matern"`/`"patern"` ou é exatamente `"Mãe"`/`"Pai"`, retorna `kinshipDegree` intacto (evitando redundância como *"Avô Materno — Lado Materno"*); caso contrário, anexa `" — Lado Materno"` ou `" — Lado Paterno"` quando o ramo resolvido for `maternal` ou `paternal`.
- **Rationale**: Atende simultaneamente `FR-003`, `FR-004` e `FR-006` com lógica única compartilhada entre Web, Android, Dashboard e Dossiê PDF.

## 3. Deduplicação na Cópia entre Irmãos

- **Decision**: Atualizar a chave de deduplicação em `deduplicateFamilyHistoryCopy` para `${conditionLabel}::${kinshipDegree}::${resolveFamilyLineage(item)}` e preservar `lineage: item.lineage` no item copiado.
- **Rationale**: Permite que um perfil tenha, por exemplo, *Hipertensão — Bisavô (Lado Materno)* e *Hipertensão — Bisavô (Lado Paterno)* sem que o segundo seja descartado como duplicado durante a cópia entre irmãos (`FR-007`, `SC-004`).
