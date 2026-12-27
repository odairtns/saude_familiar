# Contracts — API Routes, Repository & Core Helpers (Feature 005)

**Feature**: `005-correcoes-ux-pesquisa-personas`  
**Date**: 2026-12-27

---

## 1. HTTP API Contract: `POST /api/account/delete`

Exclui definitivamente a conta do usuário autenticado (LGPD), limpando vínculos em núcleos familiares e removendo núcleos exclusivos em cascata.

- **Auth**: Obrigatório `Authorization: Bearer <Firebase ID Token>`.
- **Request Body**:
  ```json
  {
    "confirmation": "EXCLUIR"
  }
  ```
- **Validation**:
  - Retorna `401` se o token estiver ausente ou inválido.
  - Retorna `400` se `confirmation !== "EXCLUIR"`.
- **Server-side Behavior** (Firebase Admin SDK):
  1. Verifica token e extrai `uid`.
  2. Lista todas as famílias onde `memberIds` contém `uid`.
  3. Para cada família:
     - Se `memberIds.length === 1` (único membro): remove subcoleções (`profiles`, `exams`, `examResults`, `medications`, `vaccines`, `appointments`, `surgeriesHospitalizations`, `familyHistory`, `professionals`, `labs`, `documents`, `invites`, `auditLogs`), remove arquivos no Storage sob `families/{familyId}/` e exclui o documento `families/{familyId}`.
     - Se há outros membros: se `uid` for o único `admin`, promove o próximo membro mais antigo para `admin` (ou retorna `409` pedindo transferência explícita se aplicável — decisão: remover `uid` e promover outro membro se restar apenas não-admins, garantindo que o núcleo não fique órfão).
  4. Remove `users/{uid}` no Firestore.
  5. Chama `adminAuth.deleteUser(uid)`.
- **Success Response (`200 OK`)**:
  ```json
  {
    "deleted": true,
    "removedFamilies": ["fam_..."],
    "leftFamilies": ["fam_..."]
  }
  ```

---

## 2. Repository Contract Extensions (`packages/core/src/repositories/types.ts`)

Extensões à interface `HealthDataRepository` (implementadas em `DemoHealthRepository` e `FirebaseHealthRepository`):

```ts
export interface AuditActorContext {
  uid: string;
  displayName?: string;
  email?: string;
}

export interface MoveProfileResult {
  profile: HealthProfile;
  movedCounts: {
    exams: number;
    examResults: number;
    medications: number;
    vaccines: number;
    appointments: number;
    surgeriesHospitalizations: number;
    familyHistory: number;
    documents: number;
  };
}
```

### Novos / Estendidos métodos:
1. **`moveProfileToFamily(sourceFamilyId: string, targetFamilyId: string, profileId: string, actorUid: string, actor?: AuditActorContext): Promise<MoveProfileResult>`**
   - Copia o perfil e todas as subcoleções filtradas por `profileId` para `targetFamilyId` (atualizando `familyId`), remove os documentos da origem e grava `auditLogs` em ambos os núcleos.
   - Lança erro se `sourceFamilyId === targetFamilyId` ou se o usuário não for `admin` em ambos os núcleos.
2. **`recordMedicationDose(familyId: string, medicationId: string, actorUid: string, recordedBy: string, notes?: string): Promise<Medication>`**
   - Atualiza `lastDoseTakenAt` (ISO atual), `lastDoseRecordedBy`, `lastDoseNotes` e grava entrada descritiva em `auditLogs`.
3. **Contexto opcional de autor em gravações de auditoria**:
   - Aceitar `actor?: { displayName?: string; email?: string }` ou resolver automaticamente via `family.members[actorUid]` ao gravar `auditLogs`, garantindo retrocompatibilidade com assinaturas existentes em `apps/mobile` e testes unitários.

---

## 3. Core Pure Helpers (`packages/core/src/utils/index.ts`)

1. **`mapFirebaseAuthError(error: unknown): string`**
   - Traduz códigos do Firebase Auth (`auth/email-already-in-use`, `auth/invalid-credential`, `auth/wrong-password`, `auth/user-not-found`, `auth/weak-password`, `auth/invalid-email`, `auth/too-many-requests`, `auth/popup-closed-by-user`, `auth/network-request-failed`) para mensagens amigáveis em português. Nunca retorna strings contendo `"Firebase: Error"`.
2. **`formatDateTimePtBr(iso?: string | null): string`**
   - Formata ISO timestamp para `DD/MM/AAAA às HH:mm` no fuso local (fallback `"—"`).
3. **`formatAuditLogEntry(log: AuditLog, members?: Record<string, FamilyMember>): { actorLabel: string; description: string; dateTimeLabel: string }`**
   - Produz saída 100% em português humano para renderização na Trilha de Auditoria.
4. **`computeNiceYDomain(values: number[]): [number, number]`**
   - Calcula limites mínimo e máximo arredondados em passos legíveis (ex.: `[0, 6]` em vez de `[0.42, 6.11]`).
5. **`generateRecurringAppointmentDates(startIso: string, pattern: "weekly" | "biweekly" | "monthly", count: number): string[]`**
   - Gera entre `2` e `24` timestamps ISO mantendo o horário original.

---

## 4. Public Legal Web Routes (`apps/web`)

- `GET /termos` — Termos de Uso do Saúde Familiar (página pública estática, sem exigir autenticação).
- `GET /privacidade-politica` — Política de Privacidade e LGPD (controlador, base legal, uso opcional da Gemini API, portabilidade JSON e exclusão definitiva; página pública estática).
