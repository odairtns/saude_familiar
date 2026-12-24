# Interface & API Contracts: Fase 1 — Plataforma Web Completa e Núcleo de Saúde Familiar

**Feature**: `001-fase-1-plataforma-web` | **Date**: 2026-12-22

Todas as rotas HTTP em `apps/web/src/app/api/**` são projetadas para consumo tanto pelo cliente Web (Fase 1) quanto pelo cliente Android Expo (Fase 2), exigindo autenticação via cabeçalho `Authorization: Bearer <Firebase ID Token>` (exceto quando explicitamente em Modo Demonstração local).

---

## 1. `POST /api/exams/extract` — Extração Assistida de Biomarcadores de PDF

Processa um PDF/imagem de exame laboratorial via Gemini API no servidor, normaliza os biomarcadores contra `biomarkerCatalog` e retorna uma prévia estruturada para conferência manual obrigatória (nunca grava automaticamente no banco).

### Request
- **Headers:**
  - `Authorization: Bearer <firebase-id-token>` *(obrigatório em modo real; em Modo Demonstração o cliente usa simulador local sem chamar o servidor)*
  - `Content-Type: multipart/form-data`
- **Form Fields:**
  - `file`: arquivo binário (`application/pdf`, `image/jpeg`, `image/png`, `image/webp`, máx. `10 MB`)
  - `privacyConsent`: `"true"` *(obrigatório — confirma que o usuário leu o aviso de privacidade)*

### Response `200 OK`
```json
{
  "examDate": "2026-10-15",
  "suggestedTitle": "Perfil Tireoidiano e Hemograma",
  "suggestedCategory": "lab",
  "suggestedExamTypeCode": "PERFIL_TIREOIDIANO",
  "suggestedLabName": "Fleury",
  "summary": "Exame laboratorial com 2 biomarcadores identificados para conferência.",
  "warnings": [],
  "biomarkers": [
    {
      "rawName": "TSH Ultra-sensível",
      "biomarkerCode": "TSH",
      "biomarkerStandardName": "TSH",
      "valueNumeric": 2.45,
      "valueText": "2,45",
      "unit": "µUI/mL",
      "refMin": 0.4,
      "refMax": 4.5,
      "isOutOfRange": false,
      "confidence": "high"
    }
  ]
}
```

### Error Responses
- `400 Bad Request`: `privacyConsent !== "true"` ou arquivo ausente/formato inválido.
- `401 Unauthorized`: token Firebase ausente ou inválido.
- `413 Payload Too Large`: arquivo excede `10 MB`.
- `422 Unprocessable Entity`: PDF corrompido, protegido por senha ou sem texto/imagem legível (retorna `{ error, code: "UNREADABLE_DOCUMENT", fallbackToManual: true }`).
- `502 Bad Gateway` / `503 Service Unavailable`: falha temporária ou chave Gemini não configurada (retorna `{ error, code: "AI_UNAVAILABLE", fallbackToManual: true }`).

---

## 1b. `POST /api/vaccines/extract` — Importação Assistida de Carteirinha de Vacinação

Processa foto ou PDF de uma carteirinha de vacinação via Gemini API no servidor e retorna uma lista estruturada de vacinas/doses identificadas para conferência, edição e gravação em lote pelo usuário (nunca grava automaticamente no banco).

### Request
- **Headers:** `Authorization: Bearer <firebase-id-token>`, `Content-Type: multipart/form-data`
- **Form Fields:**
  - `file`: imagem ou PDF (`application/pdf`, `image/jpeg`, `image/png`, `image/webp`, máx. `10 MB`)
  - `privacyConsent`: `"true"` *(obrigatório)*

### Response `200 OK`
```json
{
  "warnings": [],
  "vaccines": [
    {
      "name": "Tríplice Viral (SCR)",
      "dose": "1ª dose",
      "appliedDate": "2023-05-14",
      "nextDoseDate": "2023-08-14",
      "lot": "234AB",
      "manufacturer": "Bio-Manguinhos",
      "location": "UBS Central",
      "notes": ""
    }
  ]
}
```

### Error Responses
- Mesma matriz de erros de `POST /api/exams/extract` (`400`, `401`, `413`, `422` com `fallbackToManual: true`, `503`).

---

## 2. `POST /api/families/invite/accept` — Aceite Seguro de Convite Familiar

Valida um código de convite emitido por um `admin` e vincula atomicamente o usuário autenticado ao núcleo familiar com o papel definido no convite.

### Request
- **Headers:**
  - `Authorization: Bearer <firebase-id-token>`
  - `Content-Type: application/json`
- **Body:**
```json
{
  "familyId": "fam_abc123",
  "code": "X9K2M7P4"
}
```

### Response `200 OK`
```json
{
  "familyId": "fam_abc123",
  "familyName": "Família Silva",
  "role": "editor",
  "joinedAt": "2026-12-22T21:45:00.000Z"
}
```

### Error Responses
- `400 Bad Request`: `familyId` ou `code` ausente/inválido.
- `401 Unauthorized`: token Firebase ausente ou inválido.
- `404 Not Found`: convite inexistente (sem revelar detalhes do núcleo).
- `409 Conflict`: usuário já é membro do núcleo ou convite já utilizado.
- `410 Gone`: convite expirado ou revogado.

---

## 3. Contrato do Repositório Compartilhado (`@saude-familiar/core`)

Interface `HealthDataRepository` implementada por `FirebaseHealthRepository` e `DemoHealthRepository`:

```ts
export interface HealthDataRepository {
  // Families & Members
  listUserFamilies(uid: string): Promise<Family[]>;
  createFamily(input: CreateFamilyInput): Promise<Family>;
  createInvite(familyId: string, role: AssignableFamilyRole, createdBy: string): Promise<FamilyInvite>;
  updateMemberRole(familyId: string, targetUid: string, role: AssignableFamilyRole): Promise<void>;
  removeMember(familyId: string, targetUid: string): Promise<void>;

  // Profiles
  listProfiles(familyId: string): Promise<HealthProfile[]>;
  saveProfile(familyId: string, profile: HealthProfileInput): Promise<HealthProfile>;
  deleteProfileCascade(familyId: string, profileId: string, actorUid: string): Promise<void>;

  // Shared Directory Entities
  listProfessionals(familyId: string): Promise<Professional[]>;
  saveProfessional(familyId: string, input: ProfessionalInput): Promise<Professional>;
  deleteProfessional(familyId: string, id: string): Promise<void>;

  listLabs(familyId: string): Promise<Lab[]>;
  saveLab(familyId: string, input: LabInput): Promise<Lab>;
  deleteLab(familyId: string, id: string): Promise<void>;

  // Clinical Modules (scoped by familyId + profileId)
  listExams(familyId: string, profileId: string): Promise<Exam[]>;
  saveExamWithResults(familyId: string, exam: ExamInput, results: ExamResultInput[]): Promise<{ exam: Exam; results: ExamResult[] }>;
  listExamResults(familyId: string, profileId: string): Promise<ExamResult[]>;
  deleteExam(familyId: string, examId: string): Promise<void>;

  listMedications(familyId: string, profileId: string): Promise<Medication[]>;
  saveMedication(familyId: string, input: MedicationInput): Promise<Medication>;
  deleteMedication(familyId: string, id: string): Promise<void>;

  listVaccines(familyId: string, profileId: string): Promise<Vaccine[]>;
  saveVaccine(familyId: string, input: VaccineInput): Promise<Vaccine>;
  deleteVaccine(familyId: string, id: string): Promise<void>;

  listAppointments(familyId: string, profileId: string): Promise<Appointment[]>;
  saveAppointment(familyId: string, input: AppointmentInput): Promise<Appointment>;
  deleteAppointment(familyId: string, id: string): Promise<void>;

  listSurgeriesHospitalizations(familyId: string, profileId: string): Promise<SurgeryHospitalization[]>;
  saveSurgeryHospitalization(familyId: string, input: SurgeryHospitalizationInput): Promise<SurgeryHospitalization>;
  deleteSurgeryHospitalization(familyId: string, id: string): Promise<void>;

  listFamilyHistory(familyId: string, profileId: string): Promise<FamilyHistoryItem[]>;
  saveFamilyHistory(familyId: string, input: FamilyHistoryInput): Promise<FamilyHistoryItem>;
  copyFamilyHistory(familyId: string, sourceProfileId: string, targetProfileId: string): Promise<FamilyHistoryItem[]>;
  deleteFamilyHistory(familyId: string, id: string): Promise<void>;

  // Documents & LGPD
  listDocuments(familyId: string, profileId: string): Promise<HealthDocument[]>;
  uploadDocument(familyId: string, input: UploadDocumentInput): Promise<HealthDocument>;
  deleteDocument(familyId: string, documentId: string): Promise<void>;
  exportProfileBundle(familyId: string, profileId: string, actorUid: string): Promise<ProfileExportBundle>;
  listAuditLogs(familyId: string): Promise<AuditLog[]>;
}
```

---

## 4. Contrato de Exportação Portátil LGPD (`ProfileExportBundle v1`)

```json
{
  "schemaVersion": "1.0.0",
  "exportedAt": "2026-12-22T21:45:00.000Z",
  "disclaimer": "Documento organizacional gerado pelo Saúde Familiar. Não constitui diagnóstico ou parecer médico.",
  "family": { "id": "...", "name": "..." },
  "profile": { "...": "inclui perinatalHistory completo independentemente de showPerinatalInSummary" },
  "medications": [],
  "vaccines": [],
  "exams": [],
  "examResults": [],
  "appointments": [],
  "surgeriesHospitalizations": [],
  "familyHistory": [],
  "professionals": [],
  "labs": [],
  "documents": []
}
```
