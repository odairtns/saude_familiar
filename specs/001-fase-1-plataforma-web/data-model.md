# Data Model: Fase 1 — Plataforma Web Completa e Núcleo de Saúde Familiar

**Feature**: `001-fase-1-plataforma-web` | **Date**: 2026-12-22

Todos os documentos clínicos são isolados sob `families/{familyId}/...` no Cloud Firestore e compartilhados por tipagem estrita + validação **Zod** em `packages/core`.

## 1. Coleções Firestore e Esquema de Entidades

### 1.1 `users/{uid}`
| Campo | Tipo | Obrigatório | Regra / Validação |
| :--- | :--- | :---: | :--- |
| `uid` | `string` | Sim | ID do Firebase Auth |
| `displayName` | `string` | Sim | 1..120 chars |
| `email` | `string` | Sim | E-mail válido |
| `photoUrl` | `string \| null` | Não | URL opcional |
| `familyIds` | `string[]` | Sim | IDs dos núcleos familiares em que o usuário participa |
| `themePreference` | `'light' \| 'dark' \| 'system'` | Sim | Padrão `'light'` |
| `createdAt` | `ISO8601 string` | Sim | Timestamp de criação |
| `updatedAt` | `ISO8601 string` | Sim | Timestamp de atualização |

### 1.2 `families/{familyId}`
| Campo | Tipo | Obrigatório | Regra / Validação |
| :--- | :--- | :---: | :--- |
| `id` | `string` | Sim | UUID/docId |
| `name` | `string` | Sim | 2..100 chars (ex.: "Família Silva") |
| `createdBy` | `string` | Sim | `uid` criador |
| `memberIds` | `string[]` | Sim | Lista de `uid`s para consulta `array-contains` |
| `members` | `Record<uid, FamilyMember>` | Sim | `{ role: 'admin' \| 'editor' \| 'viewer' \| 'caregiver', displayName, email, joinedAt }` |
| `createdAt` / `updatedAt` | `ISO8601 string` | Sim | Timestamps |

**Regra de Integridade:** Pelo menos 1 membro com `role === 'admin'` DEVE permanecer no núcleo (exceto na exclusão completa do núcleo).

### 1.3 `families/{familyId}/invites/{code}`
| Campo | Tipo | Obrigatório | Regra / Validação |
| :--- | :--- | :---: | :--- |
| `code` | `string` | Sim | Código único aleatório (ex.: 8–12 chars URL-safe) |
| `familyId` | `string` | Sim | Referência ao núcleo |
| `familyName` | `string` | Sim | Nome exibido ao aceitar |
| `role` | `'admin' \| 'editor' \| 'viewer'` | Sim | Papel concedido (`caregiver` reservado em schema, fora da UI inicial) |
| `createdBy` | `string` | Sim | `uid` do admin |
| `expiresAt` | `ISO8601 string` | Sim | Padrão: +7 dias |
| `usedBy` | `string \| null` | Não | `uid` que aceitou |
| `usedAt` | `ISO8601 string \| null` | Não | Timestamp de uso |
| `revoked` | `boolean` | Sim | Padrão `false` |

**Transição de Estado:** `active` → `used` (uso único) | `revoked` | `expired` (`now > expiresAt`).

### 1.4 `families/{familyId}/profiles/{profileId}`
| Campo | Tipo | Obrigatório | Regra / Validação |
| :--- | :--- | :---: | :--- |
| `id` | `string` | Sim | UUID |
| `familyId` | `string` | Sim | Núcleo proprietário |
| `profileType` | `'child' \| 'adult'` | Sim | Define exibição padrão de dados gestacionais/perinatais |
| `name` | `string` | Sim | 2..120 chars |
| `birthDate` | `YYYY-MM-DD` | Sim | Data de nascimento válida (não futura) |
| `relationship` | `string` | Sim | Catálogo `relationships` + personalizado |
| `sex` | `string` | Sim | Catálogo `sexOptions` |
| `bloodType` | `BloodType` | Sim | Catálogo `bloodTypes` (`A+`..`O-`, `Não informado`) |
| `allergies` | `string[]` | Sim | Lista de alergias (destaque em alto contraste no Dashboard) |
| `chronicConditions` | `string[]` | Sim | Condições crônicas/relevantes |
| `emergencyContact` | `{ name?: string; phone?: string; relationship?: string }` | Não | Contato rápido |
| `perinatalHistory` | `PerinatalHistory \| null` | Não | Estruturado em 2 sub-blocos (ver abaixo); **nunca apagado** |
| `showPerinatalInSummary` | `boolean` | Sim | Padrão `true` se `child`, `false` se `adult` (`FR-005a`) |
| `notes` | `string` | Não | Observações gerais |
| `createdAt` / `updatedAt` | `ISO8601 string` | Sim | Timestamps |

**Subestrutura `PerinatalHistory` (todos os campos opcionais):**
- `gestation`: `{ gestationWeeks?: number; complications?: string; prenatalNotes?: string }`
- `birth`: `{ birthType?: 'normal' | 'cesarea' | 'forceps' | 'outro'; birthWeightGrams?: number; birthLengthCm?: number; headCircumferenceCm?: number; apgar1?: number; apgar5?: number; neededNicu?: boolean; nicuNotes?: string; neonatalScreenings?: { pezinho?: string; orelhinha?: string; coracaozinho?: string; olhinho?: string } }`

**Regra de Ciclo de Vida Perinatal (`FR-005a`):**
- Se idade calculada >= 12 anos e `showPerinatalInSummary === true`, a UI exibe um aviso gentil não bloqueante sugerindo arquivar o bloco perinatal; o usuário decide manter ou desligar.
- Quando `showPerinatalInSummary === false`, os dados ficam recolhidos como *"Histórico Perinatal (Arquivado)"* na Ficha Completa, são omitidos do Dossiê PDF e permanecem integralmente na exportação JSON LGPD.

### 1.5 `families/{familyId}/professionals/{professionalId}`
| Campo | Tipo | Obrigatório | Regra / Validação |
| :--- | :--- | :---: | :--- |
| `id` | `string` | Sim | UUID |
| `category` | `'medical' \| 'therapy' \| 'dental'` | Sim | Filtra lista pré-preenchida de especialidades (Médico, Terapeuta ou Odontologia/Dentista) |
| `name` | `string` | Sim | 2..120 chars |
| `specialty` | `string` | Sim | Catálogo `medicalSpecialties`, `therapySpecialties` ou `dentalSpecialties` + personalizado |
| `registryType` | `'CRM' \| 'CRP' \| 'CREFITO' \| 'CRFa' \| 'CRN' \| 'CRO' \| 'Outro'` | Não | Conselho profissional |
| `registryNumber` | `string` | Não | Número/UF do conselho |
| `phone` | `string` | Não | Telefone |
| `whatsapp` | `string` | Não | Número para atalho direto WhatsApp |
| `email` | `string` | Não | E-mail |
| `address` | `string` | Não | Endereço do consultório |
| `rating` | `number (1..5)` | Não | Avaliação pessoal opcional |
| `notes` | `string` | Não | Observações de atendimento |

### 1.6 `families/{familyId}/labs/{labId}`
| Campo | Tipo | Obrigatório | Regra / Validação |
| :--- | :--- | :---: | :--- |
| `id` | `string` | Sim | UUID |
| `name` | `string` | Sim | Nome padronizado (ex.: "Fleury", "Delboni", "Sabin") |
| `type` | `'lab' \| 'imaging_center' \| 'hospital' \| 'clinic'` | Sim | Classificação do estabelecimento |
| `phone` / `address` / `notes` | `string` | Não | Dados opcionais |

### 1.7 `families/{familyId}/exams/{examId}` e `examResults/{resultId}`
**`exams`:**
- `id`, `profileId`, `professionalId?`, `professionalName?`, `labId?`, `labName?`, `category` (`'lab' | 'imaging' | 'clinical_report'`), `examTypeCode`, `examTypeLabel`, `title`, `examDate` (`YYYY-MM-DD`), `summary`, `notes`, `createdAt`, `updatedAt`.

**`examResults`:**
- `id`, `examId`, `profileId`, `labId?`, `labName?`, `biomarkerCode` (normalizado via `biomarkerCatalog`), `biomarkerStandardName`, `rawName`, `valueNumeric?`, `valueText?`, `unit`, `refMin?`, `refMax?`, `isOutOfRange` (`boolean`, calculado quando `valueNumeric` e limites existem), `measuredAt` (`YYYY-MM-DD`), `createdAt`.

### 1.8 `families/{familyId}/medications/{medicationId}`
- `id`, `profileId`, `professionalId?`, `professionalName?`, `name`, `dosage`, `frequency`, `reason?` *(motivo/indicação exibido discretamente no subtítulo do card)*, `startDate` (`YYYY-MM-DD`), `endDate?`, `isActive` (`boolean`), `sideEffects` (`string`), `notes`, `createdAt`, `updatedAt`.
- **Transição:** `isActive: true` (*Em Uso*) ↔ `isActive: false` (*Histórico Completo*, preservando `sideEffects` e `professionalName`).

### 1.9 `families/{familyId}/vaccines/{vaccineId}`
- `id`, `profileId`, `name`, `dose`, `appliedDate?` (`YYYY-MM-DD`), `nextDoseDate?` (`YYYY-MM-DD`), `lot?`, `manufacturer?`, `location?`, `notes`, `createdAt`, `updatedAt`.
- **Regra de Agrupamento:** se `nextDoseDate` estiver preenchida e for `<= hoje + 30 dias` (ou se `appliedDate` estiver vazia), aparece em **Pendentes/Próximas** e alimenta o badge passivo do Dashboard.

### 1.10 `families/{familyId}/appointments/{appointmentId}`
- `id`, `profileId`, `professionalId?`, `professionalName?`, `startsAt` (`ISO8601`), `location`, `reason`, `conductSummary`, `status` (`'scheduled' | 'completed' | 'canceled'`), `notes`, `createdAt`, `updatedAt`.

### 1.11 `families/{familyId}/surgeriesHospitalizations/{recordId}`
- `id`, `profileId`, `professionalId?`, `professionalName?`, `type` (`'surgery' | 'hospitalization'`), `title`, `startDate` (`YYYY-MM-DD`), `endDate?`, `hospital`, `reason`, `complications?`, `summary`, `notes`, `createdAt`, `updatedAt`.

### 1.12 `families/{familyId}/familyHistory/{historyId}`
- `id`, `profileId`, `conditionCode`, `conditionLabel` (catálogo pré-preenchido + *Outra*), `kinshipDegree` (catálogo com lado materno/paterno), `notes`, `createdAt`, `updatedAt`.
- **Ação de Cópia:** `copyFamilyHistory(sourceProfileId, targetProfileId)` duplica registros sem duplicar pares idênticos `(conditionLabel, kinshipDegree)`.

### 1.13 `families/{familyId}/documents/{documentId}` e `auditLogs/{logId}`
- **`documents`:** `id`, `profileId`, `relatedCollection` (`'exams' | 'vaccines' | 'appointments' | 'medications' | 'surgeriesHospitalizations'`), `relatedId`, `fileName`, `mimeType` (`application/pdf | image/jpeg | image/png | image/webp`), `storagePath` (`families/{familyId}/documents/{documentId}/{fileName}`), `sizeBytes` (`<= 10_485_760`), `uploadedBy`, `createdAt`.
- **`auditLogs`:** `id`, `userId`, `action` (`'create' | 'update' | 'delete' | 'export'`), `entity`, `entityId`, `metadata?`, `createdAt`.

---

## 2. Catálogos Pré-Preenchidos (`packages/core/src/catalogs/`)

- **`bloodTypes`:** `A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`, `Não informado`.
- **`relationships`:** `Titular (Eu)`, `Filho(a)`, `Cônjuge / Parceiro(a)`, `Pai`, `Mãe`, `Irmão(ã)`, `Avô/Avó`, `Neto(a)`, `Outro`.
- **`sexOptions`:** `Feminino`, `Masculino`, `Outro`, `Prefiro não informar`.
- **`birthTypes`:** `Normal`, `Cesárea`, `Fórceps`, `Outro`.
- **`medicalSpecialties`:** `Pediatra`, `Endocrinologista`, `Hematologista`, `Otorrinolaringologista`, `Clínico Geral`, `Cardiologista`, `Neurologista`, `Neuropediatra`, `Oftalmologista`, `Dermatologista`, `Ortopedista`, `Ginecologista / Obstetra`, `Pneumologista`, `Gastroenterologista`, `Psiquiatra`, `Geneticista`, `Alergista / Imunologista`, `Urologista`, `Outra`.
- **`therapySpecialties`:** `Fisioterapia`, `Fonoaudiologia`, `Terapia Ocupacional (TO)`, `Psicologia`, `Nutrição`, `Psicopedagogia`, `Musicoterapia`, `Equoterapia`, `Outra`.
- **`dentalSpecialties`:** `Dentista Clínico Geral`, `Odontopediatra`, `Ortodontista`, `Endodontista`, `Periodontista`, `Cirurgião Bucomaxilofacial`, `Implantodontista`, `Outra`.
- **`examTypes`:** `Painel / Múltiplos Exames (Opcional)`, `Hemograma Completo`, `Perfil Tireoidiano (TSH / T4 Livre)`, `Perfil Lipídico`, `Glicemia / HbA1c`, `Vitaminas e Ferro (Vit D, B12, Ferritina)`, `Função Renal e Hepática`, `Urina / Fezes`, `Raio-X`, `Ultrassonografia`, `Ressonância Magnética`, `Tomografia`, `Eletrocardiograma / Ecocardiograma`, `Audiometria / BERA`, `Laudo Médico / Relatório Terapêutico`, `Outro`.
- **`defaultLabs`:** `Fleury`, `Delboni`, `Lavoisier`, `Sabin`, `Dasa`, `Hermes Pardini`, `Rede Pública / SUS`.
- **`familyHistoryConditions`:** `Diabetes`, `Hipertensão`, `Cardiopatia`, `Câncer`, `Tireoide`, `Asma / Alergia`, `Autoimune`, `Hematológica`, `Neurológica`, `Saúde Mental`, `Outra`.
- **`kinshipDegrees`:** `Pai`, `Mãe`, `Irmão(ã)`, `Avô Materno`, `Avó Materna`, `Avô Paterno`, `Avó Paterna`, `Tio(a) Materno(a)`, `Tio(a) Paterno(a)`, `Outro`.
- **`biomarkerCatalog`:** ~30 biomarcadores padronizados (ex.: `TSH`, `T4_LIVRE`, `VITAMINA_D`, `VITAMINA_B12`, `FERRITINA`, `HEMOGLOBINA`, `HEMATOCRITO`, `LEUCOCITOS`, `PLAQUETAS`, `GLICOSE`, `HBA1C`, `COLESTEROL_TOTAL`, `LDL`, `HDL`, `TRIGLICERIDEOS`, `CREATININA`, `UREIA`, `TGO_AST`, `TGP_ALT`, `PCR`, `FERRO_SERICO`, `CALCIO`, `ZINCO`, `ACIDO_URICO`, etc.) com `aliases[]` e `defaultUnit`.

---

## 3. Matriz de Segurança (Firestore & Storage Rules)

| Operação | `admin` | `editor` | `viewer` | `caregiver` *(standby)* | Não-membro |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Ler núcleo, perfis, registros e documentos | Sim | Sim | Sim | Sim | **Negado** |
| Criar/editar registros clínicos e anexos | Sim | Sim | **Negado** | Sim | **Negado** |
| Gerenciar membros, convites e excluir perfis | Sim | **Negado** | **Negado** | **Negado** | **Negado** |
| Excluir documentos no Storage | Sim | Sim | **Negado** | **Negado** | **Negado** |
