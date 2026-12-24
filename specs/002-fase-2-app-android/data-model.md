# Data Model: Fase 2 — Aplicativo Móvel Android Integrado

**Feature**: `002-fase-2-app-android` | **Date**: 2026-12-24

## 1. Entidades de Domínio Compartilhadas (100% Reutilizadas da Fase 1)

O aplicativo Android (`apps/mobile`) consome diretamente `@saude-familiar/core`, operando sobre as mesmas **14 entidades canônicas**, schemas Zod, catálogos pré-preenchidos e regras de segurança definidas em [`specs/001-fase-1-plataforma-web/data-model.md`](../001-fase-1-plataforma-web/data-model.md):

- `users`, `families`, `invites`, `profiles` (incluindo `perinatalHistory` em 2 sub-blocos + `showPerinatalInSummary` + sugestão gentil aos 12+ anos), `professionals` (`medical` | `therapy` | `dental` + `CRO`), `labs`, `exams`, `examResults`, `medications` (com `reason` discreto e `sideEffects`), `vaccines`, `appointments`, `surgeriesHospitalizations`, `familyHistory`, `documents` e `auditLogs`.

Nenhuma entidade de domínio é duplicada ou redefinida na Fase 2.

---

## 2. Estado Local de Sincronização e Cache Offline Mobile (`FR-002a`)

Estado mantido exclusivamente no cliente Android (`apps/mobile/src/lib/sync-store.ts`) e persistido via `AsyncStorage`:

### `MobileSyncState`
| Campo | Tipo | Obrigatório | Regra / Validação |
| :--- | :--- | :---: | :--- |
| `status` | `'synced' \| 'syncing' \| 'offline' \| 'demo'` | Sim | Estado exibido no selo clicável do cabeçalho global |
| `isConnected` | `boolean` | Sim | Detectado continuamente via `NetInfo` |
| `lastSyncedAt` | `ISO8601 string \| null` | Não | Atualizado a cada leitura/sincronização concluída na nuvem |
| `pendingWritesCount` | `number` | Sim | Inteiro `>= 0` indicando alterações locais aguardando confirmação na nuvem |
| `lastError` | `string \| null` | Não | Mensagem amigável caso a última tentativa de sincronização falhe |

### `OfflineSnapshotCache` (por `familyId`)
| Campo | Tipo | Obrigatório | Descrição |
| :--- | :--- | :---: | :--- |
| `familyId` | `string` | Sim | Núcleo em cache |
| `savedAt` | `ISO8601 string` | Sim | Timestamp do snapshot local |
| `family` | `Family` | Sim | Metadados e membros |
| `profiles` | `HealthProfile[]` | Sim | Perfis do núcleo |
| `professionals` | `Professional[]` | Sim | Diretório de especialistas |
| `labs` | `Lab[]` | Sim | Laboratórios padronizados |
| `byProfile` | `Record<profileId, ProfileClinicalSnapshot>` | Sim | Medicações, vacinas, exames, biomarcadores, consultas, cirurgias, histórico familiar e metadados de documentos |

**Transição de Estados do Selo de Sincronização (`FR-002a`):**
- Sessão Demo → `'demo'` (*Modo Demo — dados locais no aparelho*)
- Sem conexão (`!isConnected`) → `'offline'` (*Offline — lendo cache local*)
- Durante leitura/envio à nuvem → `'syncing'` (*Sincronizando...*)
- Conectado e `pendingWritesCount === 0` → `'synced'` (*Sincronizado*)
