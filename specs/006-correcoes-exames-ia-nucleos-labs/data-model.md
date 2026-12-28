# Data Model Extensions — Feature 006

**Feature**: `006-correcoes-exames-ia-nucleos-labs`  
**Package**: `packages/core/src/schemas/index.ts`

Todas as alterações são **retrocompatíveis** com documentos já existentes no Cloud Firestore.

---

## 1. `UserProfile` (Extensão — Núcleo Familiar Padrão)

| Campo | Tipo | Obrigatório | Descrição / Validação |
| :--- | :--- | :---: | :--- |
| `defaultFamilyId` | `string \| null` | Não | ID do núcleo familiar preferencial para abertura automática do app (Web e Android) |

---

## 2. `Lab` (Extensão — Escopo Global)

Armazenado na coleção top-level `globalLabs/{labId}` no Cloud Firestore (com leitura retrocompatível mesclada de `families/{familyId}/labs`).

| Campo | Tipo | Obrigatório | Descrição / Validação |
| :--- | :--- | :---: | :--- |
| `scope` | `"global" \| "family"` | Não | Default `"global"` para novos cadastros |
| `createdBy` | `string` | Não | UID do usuário criador (usado em `firestore.rules` para permissão de exclusão) |

**Regras de Deduplicação**:
- Ao listar laboratórios, `globalLabs` e eventuais `families/{familyId}/labs` legados são mesclados sem duplicar IDs ou nomes idênticos (case-insensitive), ordenados alfabeticamente por `name`.

---

## 3. `ExtractedBiomarkerSuggestion` & `ExamExtractionResponse` (Extensão — Laudos Evolutivos e Completos)

| Entidade / Campo | Tipo | Obrigatório | Descrição / Validação |
| :--- | :--- | :---: | :--- |
| `ExtractedBiomarkerSuggestion.measuredAt` | `string \| null` | Não | Data individual da coleta no formato `YYYY-MM-DD` (essencial para **Laudos Evolutivos** com múltiplas colunas de data) |
| `ExamExtractionResponse.documentKind` | `"laudo_evolutivo" \| "laudo_completo" \| "outro"` | Não | Tipo de laudo identificado pela IA |
| `ExamExtractionResponse.suggestedProfessionalName` | `string \| null` | Não | Nome do médico solicitante extraído do cabeçalho (ex.: `Dr(a) Ana Carolina...`) |

**Regra de Persistência**:
- Ao salvar no modal de revisão, cada `ExamResult` grava `measuredAt: row.measuredAt || examDate` (formato `YYYY-MM-DD`).
- No Laudo Evolutivo, `examDate` do documento `Exam` recebe a data de coleta mais recente presente nas colunas do laudo, enquanto cada medição mantém sua data original em `ExamResult.measuredAt`.
