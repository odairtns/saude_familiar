# Data Model Extensions — Feature 005

**Feature**: `005-correcoes-ux-pesquisa-personas`  
**Package**: `packages/core/src/schemas/index.ts` (consumido por `apps/web` e `apps/mobile`)

Todas as alterações de modelo são **retrocompatíveis** (campos opcionais ou com default seguro) para não quebrar documentos existentes no Cloud Firestore.

---

## 1. `AuditLog` (Extensão)

Permite exibir autor, data/hora e descrição legível em português na Trilha de Auditoria (`/privacidade`).

| Campo | Tipo | Obrigatório | Descrição / Validação |
| :--- | :--- | :---: | :--- |
| `id` | `string` | Sim | Identificador único do evento |
| `userId` | `string` | Sim | UID do usuário que executou a ação |
| `actorName` | `string` | Não | Nome legível do autor no momento da ação (ex.: `"Thiago Nogueira"`) |
| `actorEmail` | `string` | Não | E-mail do autor no momento da ação |
| `action` | `"create" \| "update" \| "delete" \| "export" \| "move"` | Sim | Tipo da operação (`move` adicionado para migração de perfil entre núcleos) |
| `entity` | `string` | Sim | Coleção/entidade afetada (`profile`, `medication`, `exam`, `appointment`, `vaccine`, `surgeryHospitalization`, `familyHistory`, `family`) |
| `entityId` | `string` | Sim | ID do documento afetado |
| `summary` | `string` | Não | Frase curta e legível em português (ex.: `"Atualizou medicação Clenil HFA"`). Máx. 240 chars. |
| `metadata` | `Record<string, unknown>` | Não | Metadados auxiliares não sensíveis |
| `createdAt` | `string` (ISO 8601) | Sim | Timestamp completo (usado para exibir `DD/MM/AAAA HH:mm`) |

**Regras de exibição (Fallback para registros antigos)**:
- Se `actorName` ausente: buscar `family.members[log.userId]?.displayName`, senão `"Responsável"`.
- Se `summary` ausente: compor automaticamente `"<verboPtBr(action)> <entidadePtBr(entity)>"` sem expor o ID técnico cru como texto principal.

---

## 2. `Medication` (Extensão — Check-in de Última Dose)

Permite confirmar a última dose aplicada em coordenação entre cuidadores/guarda compartilhada.

| Campo | Tipo | Obrigatório | Descrição / Validação |
| :--- | :--- | :---: | :--- |
| `lastDoseTakenAt` | `string` (ISO 8601) | Não | Data e hora da última dose administrada |
| `lastDoseRecordedBy` | `string` | Não | Nome legível de quem registrou a dose (máx. 120 chars) |
| `lastDoseNotes` | `string` | Não | Observação opcional curta (ex.: `"Tomou após o café"`, máx. 240 chars) |

**Transição de estado**:
- Disponível apenas quando `isActive === true`.
- Ao clicar em `"Registrar dose tomada"`, atualiza `lastDoseTakenAt = new Date().toISOString()`, `lastDoseRecordedBy = user.displayName`, e grava entrada em `auditLogs` (`summary: "Registrou dose aplicada de <med.name>"`).

---

## 3. `Appointment` (Extensão — Recorrência de Sessões)

Permite agendar terapias contínuas (fono, fisio, TO) sem preenchimento manual repetitivo.

| Campo | Tipo | Obrigatório | Descrição / Validação |
| :--- | :--- | :---: | :--- |
| `recurrencePattern` | `"none" \| "weekly" \| "biweekly" \| "monthly"` | Não | Padrão de repetição (default `"none"`) |
| `recurrenceGroupId` | `string` | Não | Identificador comum compartilhado entre as sessões geradas no mesmo lote |

**Regras de validação**:
- Número de ocorrências em lote: inteiro entre `2` e `24` quando `recurrencePattern !== "none"`.
- Cada ocorrência é salva como um documento `Appointment` independente em `families/{familyId}/appointments`, permitindo editar/cancelar uma sessão isoladamente ou exportar cada uma via Google Calendar / `.ics`.

---

## 4. `DossierSectionSelection` (Tipo de UI/Exportação em `@saude-familiar/core`)

Controla quais blocos entram na prévia de `/dossie` e no PDF gerado por `generateDossierPdf`.

```ts
export interface DossierSectionSelection {
  perinatal: boolean;
  medications: boolean;
  exams: boolean;
  vaccines: boolean;
  surgeries: boolean;
  appointments: boolean;
  professionals: boolean;
  familyHistory: boolean;
}
```

- **Default**: todos `true` (respeitando `profile.showPerinatalInSummary` para `perinatal`).

---

## 5. `ProfileMoveResult` (Migração de Perfil entre Núcleos)

Movimentação atômica/sequencial de um `HealthProfile` e todos os seus dados clínicos associados (`exams`, `examResults`, `medications`, `vaccines`, `appointments`, `surgeriesHospitalizations`, `familyHistory`, `documents`) de `sourceFamilyId` para `targetFamilyId`.

**Pré-condições de segurança**:
- O ator (`actorUid`) DEVE ter papel `admin` tanto em `sourceFamilyId` quanto em `targetFamilyId`.
- `sourceFamilyId !== targetFamilyId`.
- Registra evento `action: "move"` em `auditLogs` de ambos os núcleos.
