import { jsPDF } from "jspdf";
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

export interface DossierPdfData {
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

function buildDossierDoc(data: DossierPdfData): { doc: jsPDF; fileName: string } {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  const maxWidth = pageWidth - margin * 2;
  let y = 18;

  const ensureSpace = (needed = 12) => {
    if (y + needed > 280) {
      doc.addPage();
      y = 18;
    }
  };

  const addSectionTitle = (title: string) => {
    ensureSpace(14);
    y += 4;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(13, 148, 136);
    doc.text(title, margin, y);
    y += 2;
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y, pageWidth - margin, y);
    y += 5;
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
  };

  const addWrapped = (text: string, boldPrefix?: string) => {
    const full = boldPrefix ? `${boldPrefix} ${text}` : text;
    const lines = doc.splitTextToSize(full, maxWidth) as string[];
    ensureSpace(lines.length * 5 + 2);
    doc.text(lines, margin, y);
    y += lines.length * 5 + 1.5;
  };

  // Cabeçalho
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(13, 148, 136);
  doc.text("Dossiê Clínico — Saúde Familiar", margin, y);
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Núcleo: ${data.familyName} • Gerado em ${formatDatePtBr(new Date().toISOString())}`,
    margin,
    y
  );
  y += 6;

  // Ficha Base
  addSectionTitle("1. Identificação e Resumo Clínico");
  addWrapped(
    `${data.profile.name} (${formatAgeLabel(data.profile.birthDate)} — Nasc.: ${formatDatePtBr(data.profile.birthDate)})`,
    "Paciente:"
  );
  addWrapped(
    `${data.profile.relationship} | Sexo: ${data.profile.sex} | Tipo Sanguíneo: ${data.profile.bloodType}`,
    "Dados Base:"
  );
  addWrapped(
    data.profile.allergies.length > 0 ? data.profile.allergies.join(", ") : "Nenhuma registrada",
    "Alergias:"
  );
  addWrapped(
    data.profile.chronicConditions.length > 0
      ? data.profile.chronicConditions.join(", ")
      : "Nenhuma registrada",
    "Condições Crônicas:"
  );
  if (data.profile.emergencyContact?.name || data.profile.emergencyContact?.phone) {
    addWrapped(
      `${data.profile.emergencyContact.name || ""} (${data.profile.emergencyContact.relationship || ""}) — ${data.profile.emergencyContact.phone || ""}`,
      "Contato de Emergência:"
    );
  }

  const sections: DossierSectionSelection = {
    ...DEFAULT_DOSSIER_SECTIONS,
    ...(data.sections ?? {})
  };

  // Dados Gestacionais e Perinatais (respeitando FR-005a e seleção do usuário)
  if (sections.perinatal && data.profile.showPerinatalInSummary && data.profile.perinatalHistory) {
    const p = data.profile.perinatalHistory;
    addSectionTitle("Dados Gestacionais e Perinatais");
    if (p.gestation) {
      addWrapped(
        `Semanas: ${p.gestation.gestationWeeks ?? "—"} | Intercorrências: ${p.gestation.complications || "Nenhuma"}`,
        "Gestação:"
      );
      if (p.gestation.prenatalNotes) addWrapped(p.gestation.prenatalNotes, "Pré-natal:");
    }
    if (p.birth) {
      addWrapped(
        `Parto: ${p.birth.birthType || "—"} | Peso: ${p.birth.birthWeightGrams ?? "—"} g | Comp.: ${p.birth.birthLengthCm ?? "—"} cm | APGAR: ${p.birth.apgar1 ?? "—"}/${p.birth.apgar5 ?? "—"} | UTI: ${p.birth.neededNicu ? "Sim" : "Não"}`,
        "Nascimento:"
      );
    }
  }

  // Medicações Ativas
  if (sections.medications) {
    addSectionTitle("Medicações em Uso Atual");
    const activeMeds = data.medications.filter((m) => m.isActive);
    if (activeMeds.length === 0) {
      addWrapped("Nenhuma medicação ativa registrada.");
    } else {
      activeMeds.forEach((m) => {
        addWrapped(
          `${m.name} — ${m.dosage} (${m.frequency}) | Início: ${formatDatePtBr(m.startDate)}${m.professionalName ? ` | Prescritor: ${m.professionalName}` : ""}${m.sideEffects ? ` | Reações: ${m.sideEffects}` : ""}`,
          "•"
        );
      });
    }
  }

  // Últimos Exames e Biomarcadores
  if (sections.exams) {
    addSectionTitle("Exames Recentes e Biomarcadores");
    if (data.exams.length === 0) {
      addWrapped("Nenhum exame registrado.");
    } else {
      data.exams.slice(0, 8).forEach((ex) => {
        const markers = data.examResults
          .filter((r) => r.examId === ex.id)
          .map(
            (r) =>
              `${r.biomarkerStandardName}: ${r.valueNumeric ?? r.valueText} ${r.unit}${r.isOutOfRange ? " [fora da ref.]" : ""}`
          )
          .join("; ");
        addWrapped(
          `${formatDatePtBr(ex.examDate)} — ${ex.title} (${ex.labName || "Lab não informado"})${markers ? ` | ${markers}` : ""}`,
          "•"
        );
      });
    }
  }

  // Vacinas
  if (sections.vaccines) {
    addSectionTitle("Vacinas Recentes e Próximas Doses");
    if (data.vaccines.length === 0) {
      addWrapped("Nenhuma vacina registrada.");
    } else {
      data.vaccines.slice(0, 10).forEach((v) => {
        addWrapped(
          `${v.name} (${v.dose}) — Aplicada: ${formatDatePtBr(v.appliedDate)} | Próxima: ${formatDatePtBr(v.nextDoseDate)}`,
          "•"
        );
      });
    }
  }

  // Cirurgias e Internações
  if (sections.surgeries) {
    addSectionTitle("Cirurgias e Internações");
    if (data.surgeriesHospitalizations.length === 0) {
      addWrapped("Nenhuma cirurgia ou internação registrada.");
    } else {
      data.surgeriesHospitalizations.forEach((sh) => {
        addWrapped(
          `${formatDatePtBr(sh.startDate)} — [${sh.type === "surgery" ? "Cirurgia" : "Internação"}] ${sh.title} (${sh.hospital}) — ${sh.reason}`,
          "•"
        );
      });
    }
  }

  // Histórico Familiar agrupado por parentesco (FR-019)
  if (sections.familyHistory) {
    addSectionTitle("Histórico Familiar (Antecedentes Hereditários)");
    const groupedFh = groupFamilyHistoryByKinship(data.familyHistory);
    const kinships = Object.keys(groupedFh);
    if (kinships.length === 0) {
      addWrapped("Nenhum antecedente hereditário registrado.");
    } else {
      kinships.forEach((kinship) => {
        const text = groupedFh[kinship]
          .map((i) => `${i.conditionLabel}${i.notes ? ` (${i.notes})` : ""}`)
          .join("; ");
        addWrapped(text, `${kinship}:`);
      });
    }
  }

  // Últimas Consultas e Terapias
  if (sections.appointments) {
    addSectionTitle("Últimas Consultas e Terapias");
    if (data.appointments.length === 0) {
      addWrapped("Nenhuma consulta registrada.");
    } else {
      data.appointments.slice(0, 8).forEach((a) => {
        addWrapped(
          `${formatDatePtBr(a.startsAt)} — ${a.reason} (${a.professionalName || "Especialista não vinculado"})${a.conductSummary ? ` | Conduta: ${a.conductSummary}` : ""}`,
          "•"
        );
      });
    }
  }

  // Especialistas e Equipe Multidisciplinar
  if (sections.professionals && data.professionals && data.professionals.length > 0) {
    addSectionTitle("Especialistas e Equipe de Acompanhamento");
    data.professionals.forEach((prof) => {
      const reg =
        prof.registryType && prof.registryNumber
          ? ` • ${prof.registryType} ${prof.registryNumber}`
          : "";
      const phone = prof.phone || prof.whatsapp ? ` • Tel: ${prof.phone || prof.whatsapp}` : "";
      addWrapped(`${prof.name} (${prof.specialty})${reg}${phone}`, "•");
    });
  }

  // Rodapé não-diagnóstico obrigatório
  ensureSpace(16);
  y += 6;
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  const disclaimerLines = doc.splitTextToSize(NON_DIAGNOSTIC_DISCLAIMER, maxWidth) as string[];
  doc.text(disclaimerLines, margin, y);

  const slug = data.profile.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return { doc, fileName: `dossie-${slug}.pdf` };
}

export function generateDossierPdf(data: DossierPdfData): void {
  const { doc, fileName } = buildDossierDoc(data);
  doc.save(fileName);
}

export function buildDossierPdfFile(data: DossierPdfData): File {
  const { doc, fileName } = buildDossierDoc(data);
  const blob = doc.output("blob");
  return new File([blob], fileName, { type: "application/pdf" });
}
