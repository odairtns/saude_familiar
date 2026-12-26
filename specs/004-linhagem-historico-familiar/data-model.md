# Data Model: Linhagem (Ramo Materno / Paterno) no Histórico Familiar

**Feature**: `004-linhagem-historico-familiar` | **Date**: 2026-12-26

## Extensão da Entidade `FamilyHistoryItem`

Definida em `packages/core/src/schemas/index.ts`:

| Campo | Tipo | Obrigatório | Restrições / Semântica |
| :--- | :--- | :---: | :--- |
| `lineage` | `"maternal" \| "paternal" \| "direct"` | Não *(opcional para retrocompatibilidade)* | `maternal` = **Lado Materno (Mãe)**; `paternal` = **Lado Paterno (Pai)**; `direct` = **Não se aplica / Direto** (ex.: Irmão(ã)). Quando ausente em registros legados, inferido por `resolveFamilyLineage()`. |

### Catálogo Padronizado (`FAMILY_LINEAGES` em `packages/core/src/catalogs/index.ts`)
- `{ value: "maternal", label: "Lado Materno (Mãe)", shortLabel: "Lado Materno" }`
- `{ value: "paternal", label: "Lado Paterno (Pai)", shortLabel: "Lado Paterno" }`
- `{ value: "direct", label: "Não se aplica / Direto", shortLabel: "Direto" }`

### Regras Derivadas
- **Agrupamento (`groupFamilyHistoryByKinship`):** agrupa por `formatFamilyHistoryKinshipLabel(item)`.
- **Deduplicação na cópia (`deduplicateFamilyHistoryCopy`):** chave composta normalizada `(conditionLabel, kinshipDegree, resolveFamilyLineage(item))`.
