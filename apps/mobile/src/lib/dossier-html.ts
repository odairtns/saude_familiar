import {
  DEFAULT_DOSSIER_SECTIONS,
  NON_DIAGNOSTIC_DISCLAIMER,
  formatAgeLabel,
  formatDatePtBr,
  groupFamilyHistoryByKinship,
  type Appointment,
  type DossierSectionSelection,
  type Exam,
  type ExamResult,
  type FamilyHistoryItem,
  type HealthProfile,
  type Medication,
  type Professional,
  type SurgeryHospitalization,
  type Vaccine
} from "@saude-familiar/core";

export interface MobileDossierData {
  familyName: string;
  profile: HealthProfile;
  medications: Medication[];
  vaccines: Vaccine[];
  exams: Exam[];
  examResults: ExamResult[];
  appointments: Appointment[];
  surgeriesHospitalizations: SurgeryHospitalization[];
  familyHistory: FamilyHistoryItem[];
  professionals?: Professional[];
  sections?: DossierSectionSelection;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildDossierHtml(data: MobileDossierData): string {
  const sections: DossierSectionSelection = {
    ...DEFAULT_DOSSIER_SECTIONS,
    ...(data.sections ?? {})
  };
  const activeMeds = data.medications.filter((m) => m.isActive);
  const groupedFh = groupFamilyHistoryByKinship(data.familyHistory);

  const perinatalBlock =
    sections.perinatal && data.profile.showPerinatalInSummary && data.profile.perinatalHistory
      ? `
        <section>
          <h2>Dados Gestacionais e Perinatais</h2>
          <p>
            <strong>Gestação:</strong> ${data.profile.perinatalHistory.gestation?.gestationWeeks ?? "—"} semanas •
            Intercorrências: ${escapeHtml(data.profile.perinatalHistory.gestation?.complications || "Nenhuma")}
          </p>
          <p>
            <strong>Nascimento:</strong> Parto ${escapeHtml(data.profile.perinatalHistory.birth?.birthType || "—")} •
            Peso: ${data.profile.perinatalHistory.birth?.birthWeightGrams ?? "—"} g •
            APGAR: ${data.profile.perinatalHistory.birth?.apgar1 ?? "—"}/${data.profile.perinatalHistory.birth?.apgar5 ?? "—"}
          </p>
        </section>
      `
      : "";

  const medsHtml =
    activeMeds.length === 0
      ? "<p>Nenhuma medicação ativa registrada.</p>"
      : `<ul>${activeMeds
          .map(
            (m) =>
              `<li><strong>${escapeHtml(m.name)}</strong> — ${escapeHtml(m.dosage)} (${escapeHtml(m.frequency)})${
                m.reason ? ` • Motivo: ${escapeHtml(m.reason)}` : ""
              }${m.professionalName ? ` • Prescritor: ${escapeHtml(m.professionalName)}` : ""}${
                m.sideEffects ? ` • Reação adversa: ${escapeHtml(m.sideEffects)}` : ""
              }</li>`
          )
          .join("")}</ul>`;

  const surgeriesHtml =
    data.surgeriesHospitalizations.length === 0
      ? "<p>Nenhuma cirurgia ou internação registrada.</p>"
      : `<ul>${data.surgeriesHospitalizations
          .map(
            (sh) =>
              `<li>${formatDatePtBr(sh.startDate)} — <strong>[${sh.type === "surgery" ? "Cirurgia" : "Internação"}] ${escapeHtml(sh.title)}</strong> (${escapeHtml(sh.hospital)}) — ${escapeHtml(sh.reason)}</li>`
          )
          .join("")}</ul>`;

  const vaccinesHtml =
    data.vaccines.length === 0
      ? "<p>Nenhuma vacina registrada.</p>"
      : `<ul>${data.vaccines
          .slice(0, 10)
          .map(
            (v) =>
              `<li><strong>${escapeHtml(v.name)}</strong> (${escapeHtml(v.dose)}) — Aplicada: ${formatDatePtBr(v.appliedDate)}${v.nextDoseDate ? ` • Próxima: ${formatDatePtBr(v.nextDoseDate)}` : ""}</li>`
          )
          .join("")}</ul>`;

  const appointmentsHtml =
    data.appointments.length === 0
      ? "<p>Nenhuma consulta ou terapia registrada.</p>"
      : `<ul>${data.appointments
          .slice(0, 8)
          .map(
            (a) =>
              `<li>${formatDatePtBr(a.startsAt)} — <strong>${escapeHtml(a.reason)}</strong>${a.professionalName ? ` (${escapeHtml(a.professionalName)})` : ""}${a.conductSummary ? ` • ${escapeHtml(a.conductSummary)}` : ""}</li>`
          )
          .join("")}</ul>`;

  const professionalsHtml =
    !data.professionals || data.professionals.length === 0
      ? "<p>Nenhum especialista cadastrado.</p>"
      : `<ul>${data.professionals
          .map(
            (p) =>
              `<li><strong>${escapeHtml(p.name)}</strong> — ${escapeHtml(p.specialty)}${p.registryType && p.registryNumber ? ` (${escapeHtml(p.registryType)} ${escapeHtml(p.registryNumber)})` : ""}</li>`
          )
          .join("")}</ul>`;

  const fhHtml =
    Object.keys(groupedFh).length === 0
      ? "<p>Nenhum antecedente hereditário registrado.</p>"
      : Object.entries(groupedFh)
          .map(
            ([kinship, items]) =>
              `<p><strong>${escapeHtml(kinship)}:</strong> ${items
                .map((i) => `${escapeHtml(i.conditionLabel)}${i.notes ? ` (${escapeHtml(i.notes)})` : ""}`)
                .join("; ")}</p>`
          )
          .join("");

  const examsHtml =
    data.exams.length === 0
      ? "<p>Nenhum exame registrado.</p>"
      : `<ul>${data.exams
          .slice(0, 8)
          .map((ex) => {
            const markers = data.examResults
              .filter((r) => r.examId === ex.id)
              .map(
                (r) =>
                  `${escapeHtml(r.biomarkerStandardName)}: ${r.valueNumeric ?? escapeHtml(r.valueText || "")} ${escapeHtml(r.unit)}`
              )
              .join("; ");
            return `<li>${formatDatePtBr(ex.examDate)} — <strong>${escapeHtml(ex.title)}</strong>${
              ex.labName ? ` (${escapeHtml(ex.labName)})` : ""
            }${markers ? ` | ${markers}` : ""}</li>`;
          })
          .join("")}</ul>`;

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<style>
  body { font-family: Arial, sans-serif; color: #0F172A; padding: 24px; line-height: 1.45; }
  h1 { color: #0D9488; margin-bottom: 4px; font-size: 20px; }
  h2 { color: #0D9488; border-bottom: 1px solid #CBD5E1; padding-bottom: 4px; font-size: 14px; margin-top: 18px; }
  .meta { color: #64748B; font-size: 11px; margin-bottom: 14px; }
  .allergy { color: #E11D48; font-weight: bold; }
  ul { padding-left: 18px; margin: 6px 0; }
  li, p { font-size: 12px; margin: 4px 0; }
  .disclaimer { margin-top: 22px; font-size: 10px; color: #64748B; border-top: 1px solid #E2E8F0; padding-top: 10px; }
</style>
</head>
<body>
  <h1>Dossiê Clínico — Saúde Familiar</h1>
  <div class="meta">Núcleo: ${escapeHtml(data.familyName)} • Gerado em ${formatDatePtBr(new Date().toISOString())}</div>

  <section>
    <h2>Identificação e Resumo Clínico</h2>
    <p><strong>Paciente:</strong> ${escapeHtml(data.profile.name)} (${formatAgeLabel(data.profile.birthDate)} — Nasc.: ${formatDatePtBr(data.profile.birthDate)})</p>
    <p><strong>Parentesco:</strong> ${escapeHtml(data.profile.relationship)} • <strong>Sexo:</strong> ${escapeHtml(data.profile.sex)} • <strong>Tipo Sanguíneo:</strong> ${escapeHtml(data.profile.bloodType)}</p>
    <p><strong>Alergias:</strong> <span class="allergy">${escapeHtml(data.profile.allergies.join(", ") || "Nenhuma registrada")}</span></p>
    <p><strong>Condições Crônicas:</strong> ${escapeHtml(data.profile.chronicConditions.join(", ") || "Nenhuma registrada")}</p>
  </section>

  ${perinatalBlock}

  ${sections.medications ? `<section><h2>Medicações em Uso</h2>${medsHtml}</section>` : ""}
  ${sections.exams ? `<section><h2>Exames Recentes e Biomarcadores</h2>${examsHtml}</section>` : ""}
  ${sections.surgeries ? `<section><h2>Cirurgias e Internações</h2>${surgeriesHtml}</section>` : ""}
  ${sections.vaccines ? `<section><h2>Carteira de Vacinação</h2>${vaccinesHtml}</section>` : ""}
  ${sections.appointments ? `<section><h2>Consultas e Terapias</h2>${appointmentsHtml}</section>` : ""}
  ${sections.professionals && data.professionals && data.professionals.length > 0 ? `<section><h2>Especialistas e Equipe</h2>${professionalsHtml}</section>` : ""}
  ${sections.familyHistory ? `<section><h2>Histórico Familiar (Agrupado por Parentesco)</h2>${fhHtml}</section>` : ""}

  <div class="disclaimer">${escapeHtml(NON_DIAGNOSTIC_DISCLAIMER)}</div>
</body>
</html>`;
}
