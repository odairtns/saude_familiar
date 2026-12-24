"use client";

import React, { useEffect, useState } from "react";
import { Download, FileHeart, ShieldCheck } from "lucide-react";
import {
  NON_DIAGNOSTIC_DISCLAIMER,
  formatAgeLabel,
  formatDatePtBr,
  groupFamilyHistoryByKinship,
  type Appointment,
  type Exam,
  type ExamResult,
  type FamilyHistoryItem,
  type Medication,
  type SurgeryHospitalization,
  type Vaccine
} from "@saude-familiar/core";
import { generateDossierPdf } from "@/components/pdf/dossier-pdf-generator";
import { useApp } from "@/lib/app-context";

export default function DossiePage() {
  const { repository, activeFamily, activeProfile } = useApp();
  const [medications, setMedications] = useState<Medication[]>([]);
  const [vaccines, setVaccines] = useState<Vaccine[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [examResults, setExamResults] = useState<ExamResult[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [surgeries, setSurgeries] = useState<SurgeryHospitalization[]>([]);
  const [familyHistory, setFamilyHistory] = useState<FamilyHistoryItem[]>([]);

  useEffect(() => {
    if (!activeFamily || !activeProfile) return;
    void Promise.all([
      repository.listMedications(activeFamily.id, activeProfile.id),
      repository.listVaccines(activeFamily.id, activeProfile.id),
      repository.listExams(activeFamily.id, activeProfile.id),
      repository.listExamResults(activeFamily.id, activeProfile.id),
      repository.listAppointments(activeFamily.id, activeProfile.id),
      repository.listSurgeriesHospitalizations(activeFamily.id, activeProfile.id),
      repository.listFamilyHistory(activeFamily.id, activeProfile.id)
    ]).then(([m, v, e, r, a, s, fh]) => {
      setMedications(m);
      setVaccines(v);
      setExams(e);
      setExamResults(r);
      setAppointments(a);
      setSurgeries(s);
      setFamilyHistory(fh);
    });
  }, [activeFamily, activeProfile, repository]);

  if (!activeFamily || !activeProfile) return null;

  const activeMeds = medications.filter((m) => m.isActive);
  const groupedFh = groupFamilyHistoryByKinship(familyHistory);

  function handleExportPdf() {
    if (!activeFamily || !activeProfile) return;
    generateDossierPdf({
      familyName: activeFamily.name,
      profile: activeProfile,
      medications,
      vaccines,
      exams,
      examResults,
      appointments,
      surgeriesHospitalizations: surgeries,
      familyHistory
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Dossiê Clínico para Consulta</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Resumo limpo e pronto para compartilhar ou imprimir antes de uma nova consulta médica.
          </p>
        </div>
        <button type="button" onClick={handleExportPdf} className="btn-primary">
          <Download className="h-4 w-4" />
          Exportar Dossiê em PDF
        </button>
      </div>

      <article className="card-surface space-y-6 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <FileHeart className="h-7 w-7 text-teal-600" />
            <div>
              <h2 className="text-lg font-bold">{activeProfile.name}</h2>
              <p className="text-xs text-slate-500">
                {formatAgeLabel(activeProfile.birthDate)} • {activeProfile.relationship} • Tipo
                Sanguíneo: <strong>{activeProfile.bloodType}</strong>
              </p>
            </div>
          </div>
          <span className="text-xs text-slate-400">{activeFamily.name}</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-rose-600">Alergias</h3>
            <p className="mt-1 text-sm">
              {activeProfile.allergies.length > 0
                ? activeProfile.allergies.join(", ")
                : "Nenhuma registrada"}
            </p>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
              Condições Crônicas
            </h3>
            <p className="mt-1 text-sm">
              {activeProfile.chronicConditions.length > 0
                ? activeProfile.chronicConditions.join(", ")
                : "Nenhuma registrada"}
            </p>
          </div>
        </div>

        {activeProfile.showPerinatalInSummary && activeProfile.perinatalHistory && (
          <section className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
              Dados Gestacionais e Perinatais
            </h3>
            <p className="mt-1 text-sm">
              Gestação: {activeProfile.perinatalHistory.gestation?.gestationWeeks ?? "—"} semanas •
              Parto: {activeProfile.perinatalHistory.birth?.birthType || "—"} • Peso:{" "}
              {activeProfile.perinatalHistory.birth?.birthWeightGrams ?? "—"} g • APGAR:{" "}
              {activeProfile.perinatalHistory.birth?.apgar1 ?? "—"}/
              {activeProfile.perinatalHistory.birth?.apgar5 ?? "—"}
            </p>
          </section>
        )}

        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
            Medicações em Uso ({activeMeds.length})
          </h3>
          {activeMeds.length === 0 ? (
            <p className="mt-1 text-sm text-slate-500">Nenhuma medicação ativa.</p>
          ) : (
            <ul className="mt-2 space-y-1 text-sm">
              {activeMeds.map((m) => (
                <li key={m.id}>
                  <strong>{m.name}</strong> — {m.dosage} ({m.frequency})
                  {m.professionalName ? ` • ${m.professionalName}` : ""}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
            Exames Recentes ({exams.length})
          </h3>
          {exams.length === 0 ? (
            <p className="mt-1 text-sm text-slate-500">Nenhum exame registrado.</p>
          ) : (
            <ul className="mt-2 space-y-1 text-sm">
              {exams.slice(0, 6).map((ex) => (
                <li key={ex.id}>
                  {formatDatePtBr(ex.examDate)} — <strong>{ex.title}</strong> ({ex.labName || "—"})
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
            Histórico Familiar (Agrupado por Parentesco)
          </h3>
          {Object.keys(groupedFh).length === 0 ? (
            <p className="mt-1 text-sm text-slate-500">Nenhum antecedente registrado.</p>
          ) : (
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {Object.entries(groupedFh).map(([kinship, list]) => (
                <div key={kinship} className="rounded-lg border border-slate-200 p-2.5 text-sm dark:border-slate-800">
                  <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">{kinship}</p>
                  <p className="mt-0.5 text-xs">
                    {list.map((i) => `${i.conditionLabel}${i.notes ? ` (${i.notes})` : ""}`).join("; ")}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/60">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
          <p>{NON_DIAGNOSTIC_DISCLAIMER}</p>
        </div>
      </article>
    </div>
  );
}
