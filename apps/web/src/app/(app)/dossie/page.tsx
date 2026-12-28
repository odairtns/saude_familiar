"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, Download, FileHeart, Share2, ShieldCheck, SlidersHorizontal, UserPlus } from "lucide-react";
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
  type Medication,
  type Professional,
  type SurgeryHospitalization,
  type Vaccine
} from "@saude-familiar/core";
import { buildDossierPdfFile, generateDossierPdf } from "@/components/pdf/dossier-pdf-generator";
import { useApp } from "@/lib/app-context";

const ALL_SECTION_LABELS: Array<{ key: keyof DossierSectionSelection; label: string }> = [
  { key: "medications", label: "Medicações em uso" },
  { key: "exams", label: "Exames recentes" },
  { key: "surgeries", label: "Cirurgias e internações" },
  { key: "vaccines", label: "Carteira de vacinação" },
  { key: "appointments", label: "Consultas e terapias" },
  { key: "professionals", label: "Especialistas vinculados" },
  { key: "familyHistory", label: "Histórico familiar" },
  { key: "perinatal", label: "Dados gestacionais/perinatais" }
];

export default function DossiePage() {
  const { repository, activeFamily, activeProfile } = useApp();
  const [loading, setLoading] = useState(true);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [vaccines, setVaccines] = useState<Vaccine[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [examResults, setExamResults] = useState<ExamResult[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [surgeries, setSurgeries] = useState<SurgeryHospitalization[]>([]);
  const [familyHistory, setFamilyHistory] = useState<FamilyHistoryItem[]>([]);
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  const [sections, setSections] = useState<DossierSectionSelection>({
    ...DEFAULT_DOSSIER_SECTIONS,
    perinatal: false
  });

  useEffect(() => {
    if (!activeFamily || !activeProfile) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    void Promise.all([
      repository.listMedications(activeFamily.id, activeProfile.id),
      repository.listVaccines(activeFamily.id, activeProfile.id),
      repository.listExams(activeFamily.id, activeProfile.id),
      repository.listExamResults(activeFamily.id, activeProfile.id),
      repository.listAppointments(activeFamily.id, activeProfile.id),
      repository.listSurgeriesHospitalizations(activeFamily.id, activeProfile.id),
      repository.listFamilyHistory(activeFamily.id, activeProfile.id),
      repository.listProfessionals(activeFamily.id)
    ])
      .then(([m, v, e, r, a, s, fh, profs]) => {
        if (cancelled) return;
        setMedications(m);
        setVaccines(v);
        setExams(e);
        setExamResults(r);
        setAppointments(a);
        setSurgeries(s);
        setFamilyHistory(fh);
        setProfessionals(profs);

        const activeMedsCount = m.filter((item) => item.isActive).length;
        const hasPerinatal = Boolean(
          activeProfile.showPerinatalInSummary &&
            activeProfile.perinatalHistory &&
            (activeProfile.profileType === "child" ||
              activeProfile.perinatalHistory.gestation?.gestationWeeks ||
              activeProfile.perinatalHistory.birth?.birthWeightGrams)
        );
        setSections({
          perinatal: hasPerinatal,
          medications: activeMedsCount > 0,
          exams: e.length > 0,
          vaccines: v.length > 0,
          surgeries: s.length > 0,
          appointments: a.length > 0,
          professionals: profs.length > 0,
          familyHistory: fh.length > 0
        });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeFamily, activeProfile, repository]);

  if (!activeFamily) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <FileHeart className="mx-auto h-10 w-10 text-teal-600" />
        <h1 className="mt-3 text-xl font-bold text-slate-900">Nenhum núcleo familiar selecionado</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
          Selecione ou crie um núcleo familiar para visualizar e exportar o dossiê clínico.
        </p>
        <div className="mt-5 flex justify-center">
          <Link
            href="/familia"
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
          >
            Gerenciar Núcleo Familiar
          </Link>
        </div>
      </div>
    );
  }

  if (!activeProfile) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <UserPlus className="mx-auto h-10 w-10 text-teal-600" />
        <h1 className="mt-3 text-xl font-bold text-slate-900">
          Nenhum perfil cadastrado em &ldquo;{activeFamily.name}&rdquo;
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
          Para gerar o dossiê clínico em PDF, adicione ao menos um perfil neste núcleo familiar ou alterne para outro núcleo no topo da tela.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link
            href="/perfil"
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
          >
            <UserPlus className="h-4 w-4" />
            Cadastrar Perfil
          </Link>
          <Link
            href="/familia"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Trocar Núcleo Familiar
          </Link>
        </div>
      </div>
    );
  }

  const activeMeds = medications.filter((m) => m.isActive);
  const groupedFh = groupFamilyHistoryByKinship(familyHistory);
  const showPerinatalOption = Boolean(
    activeProfile.profileType === "child" ||
      (activeProfile.showPerinatalInSummary && activeProfile.perinatalHistory)
  );
  const visibleSectionLabels = showPerinatalOption
    ? ALL_SECTION_LABELS
    : ALL_SECTION_LABELS.filter((item) => item.key !== "perinatal");

  function toggleSection(key: keyof DossierSectionSelection) {
    setSections((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function buildPayload() {
    return {
      familyName: activeFamily!.name,
      profile: activeProfile!,
      medications,
      vaccines,
      exams,
      examResults,
      appointments,
      surgeriesHospitalizations: surgeries,
      familyHistory,
      professionals,
      sections
    };
  }

  function handleExportPdf() {
    if (!activeFamily || !activeProfile || loading) return;
    setShareMsg(null);
    generateDossierPdf(buildPayload());
  }

  async function handleSharePdf() {
    if (!activeFamily || !activeProfile || loading) return;
    setShareMsg(null);
    const pdfFile = buildDossierPdfFile(buildPayload());
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function" &&
      (!navigator.canShare || navigator.canShare({ files: [pdfFile] }))
    ) {
      try {
        await navigator.share({
          title: `Dossiê Clínico — ${activeProfile.name}`,
          text: `Resumo clínico de ${activeProfile.name} gerado pelo Saúde Familiar.`,
          files: [pdfFile]
        });
        return;
      } catch {
        // Usuário cancelou ou navegador não suportou envio de arquivo
      }
    }
    generateDossierPdf(buildPayload());
    setShareMsg("PDF baixado! Agora você pode anexá-lo diretamente no WhatsApp ou e-mail.");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Resumo para Consulta (Dossiê PDF)</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Blocos com dados já vêm selecionados automaticamente. Ajuste como preferir e exporte ou compartilhe o PDF.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={loading}
            className={
              loading
                ? "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-100 px-4 py-2 text-sm font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                : "inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700"
            }
          >
            <Download className="h-4 w-4" />
            {loading ? "Carregando resumo..." : "Exportar Dossiê em PDF"}
          </button>
          {!loading && (
            <button
              type="button"
              onClick={() => void handleSharePdf()}
              className="btn-secondary"
            >
              <Share2 className="h-4 w-4 text-teal-600" />
              Compartilhar PDF
            </button>
          )}
        </div>
      </div>

      {shareMsg && (
        <div className="rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs text-teal-800 dark:border-teal-900 dark:bg-teal-950/50 dark:text-teal-200">
          {shareMsg}
        </div>
      )}

      {/* Seleção de Blocos */}
      <section className="card-surface space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
            <SlidersHorizontal className="h-4 w-4" />
            Blocos incluídos na prévia e no PDF
          </div>
          <button
            type="button"
            onClick={() => {
              const allChecked = visibleSectionLabels.every(({ key }) => sections[key]);
              const nextVal = !allChecked;
              setSections((prev) => {
                const updated = { ...prev };
                for (const { key } of visibleSectionLabels) {
                  updated[key] = nextVal;
                }
                return updated;
              });
            }}
            className="rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 transition hover:bg-teal-100 dark:border-teal-900 dark:bg-teal-950/50 dark:text-teal-300"
          >
            {visibleSectionLabels.every(({ key }) => sections[key])
              ? "Desmarcar todos"
              : "Marcar todos"}
          </button>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {visibleSectionLabels.map(({ key, label }) => (
            <label
              key={key}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800/60"
            >
              <input
                type="checkbox"
                checked={sections[key]}
                onChange={() => toggleSection(key)}
                className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </section>

      {loading ? (
        <div className="card-surface space-y-4 p-6" aria-busy="true">
          <div className="h-6 w-1/3 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-20 w-full animate-pulse rounded bg-slate-100 dark:bg-slate-800/60" />
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Carregando histórico clínico completo de {activeProfile.name}...
          </p>
        </div>
      ) : (
        <article className="card-surface space-y-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <FileHeart className="h-7 w-7 text-teal-600" />
              <div>
                <h2 className="text-lg font-bold">{activeProfile.name}</h2>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {formatAgeLabel(activeProfile.birthDate)} • {activeProfile.relationship} • Tipo
                  Sanguíneo: <strong>{activeProfile.bloodType}</strong>
                </p>
              </div>
            </div>
            <span className="text-xs text-slate-600 dark:text-slate-400">{activeFamily.name}</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-rose-600">
                Alergias
              </h3>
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

          {sections.perinatal &&
            activeProfile.showPerinatalInSummary &&
            activeProfile.perinatalHistory && (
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

          {sections.medications && (
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                Medicações em Uso ({activeMeds.length})
              </h3>
              {activeMeds.length === 0 ? (
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Nenhuma medicação ativa.
                </p>
              ) : (
                <ul className="mt-2 space-y-2 text-sm">
                  {activeMeds.map((m) => (
                    <li key={m.id}>
                      <div>
                        <strong>{m.name}</strong>
                        {m.dosage ? ` — ${m.dosage}` : ""}
                        {m.frequency ? ` (${m.frequency})` : ""}
                        {m.professionalName ? ` • ${m.professionalName}` : ""}
                      </div>
                      {m.sideEffects && (
                        <p className="mt-0.5 inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            <strong>Reação adversa:</strong> {m.sideEffects}
                          </span>
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {sections.exams && (
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                Exames Recentes ({exams.length})
              </h3>
              {exams.length === 0 ? (
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Nenhum exame registrado.
                </p>
              ) : (
                <ul className="mt-2 space-y-1 text-sm">
                  {exams.slice(0, 6).map((ex) => (
                    <li key={ex.id}>
                      {formatDatePtBr(ex.examDate)} — <strong>{ex.title}</strong>
                      {ex.labName ? ` (${ex.labName})` : ""}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {sections.surgeries && (
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                Cirurgias e Internações ({surgeries.length})
              </h3>
              {surgeries.length === 0 ? (
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Nenhuma cirurgia ou internação registrada.
                </p>
              ) : (
                <ul className="mt-2 space-y-1 text-sm">
                  {surgeries.map((sh) => (
                    <li key={sh.id}>
                      {formatDatePtBr(sh.startDate)} —{" "}
                      <strong>
                        [{sh.type === "surgery" ? "Cirurgia" : "Internação"}] {sh.title}
                      </strong>{" "}
                      ({sh.hospital}) — {sh.reason}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {sections.vaccines && (
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                Carteira de Vacinação ({vaccines.length})
              </h3>
              {vaccines.length === 0 ? (
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Nenhuma vacina registrada.
                </p>
              ) : (
                <ul className="mt-2 space-y-1 text-sm">
                  {vaccines.slice(0, 10).map((v) => (
                    <li key={v.id}>
                      <strong>{v.name}</strong> ({v.dose}) — Aplicada:{" "}
                      {formatDatePtBr(v.appliedDate)}
                      {v.nextDoseDate ? ` • Próxima: ${formatDatePtBr(v.nextDoseDate)}` : ""}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {sections.appointments && (
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                Consultas e Terapias ({appointments.length})
              </h3>
              {appointments.length === 0 ? (
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Nenhuma consulta ou terapia registrada.
                </p>
              ) : (
                <ul className="mt-2 space-y-1 text-sm">
                  {appointments.slice(0, 8).map((a) => (
                    <li key={a.id}>
                      {formatDatePtBr(a.startsAt)} — <strong>{a.reason}</strong>
                      {a.professionalName ? ` (${a.professionalName})` : ""}
                      {a.conductSummary ? ` • ${a.conductSummary}` : ""}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {sections.professionals && (
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                Especialistas e Equipe ({professionals.length})
              </h3>
              {professionals.length === 0 ? (
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Nenhum especialista cadastrado no núcleo.
                </p>
              ) : (
                <ul className="mt-2 space-y-1 text-sm">
                  {professionals.map((p) => (
                    <li key={p.id}>
                      <strong>{p.name}</strong> — {p.specialty}
                      {p.registryType && p.registryNumber
                        ? ` (${p.registryType} ${p.registryNumber})`
                        : ""}
                      {p.phone || p.whatsapp ? ` • ${p.phone || p.whatsapp}` : ""}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {sections.familyHistory && (
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                Histórico Familiar (Agrupado por Parentesco)
              </h3>
              {Object.keys(groupedFh).length === 0 ? (
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Nenhum antecedente registrado.
                </p>
              ) : (
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {Object.entries(groupedFh).map(([kinship, list]) => (
                    <div
                      key={kinship}
                      className="rounded-lg border border-slate-200 p-2.5 text-sm dark:border-slate-800"
                    >
                      <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                        {kinship}
                      </p>
                      <p className="mt-0.5 text-xs">
                        {list
                          .map((i) => `${i.conditionLabel}${i.notes ? ` (${i.notes})` : ""}`)
                          .join("; ")}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
            <p>{NON_DIAGNOSTIC_DISCLAIMER}</p>
          </div>
        </article>
      )}
    </div>
  );
}
