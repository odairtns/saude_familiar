"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Droplets,
  FileHeart,
  Pill,
  Syringe,
  TrendingUp,
  UserRound,
  UsersRound
} from "lucide-react";
import {
  formatAgeLabel,
  formatDatePtBr,
  groupVaccines,
  type Appointment,
  type ExamResult,
  type FamilyHistoryItem,
  type Medication,
  type Vaccine
} from "@saude-familiar/core";
import { useApp } from "@/lib/app-context";

export default function DashboardPage() {
  const { repository, activeFamily, activeProfile } = useApp();

  const [medications, setMedications] = useState<Medication[]>([]);
  const [vaccines, setVaccines] = useState<Vaccine[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [examResults, setExamResults] = useState<ExamResult[]>([]);
  const [familyHistory, setFamilyHistory] = useState<FamilyHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeFamily || !activeProfile) {
      setLoading(false);
      return;
    }
    setLoading(true);
    void Promise.all([
      repository.listMedications(activeFamily.id, activeProfile.id),
      repository.listVaccines(activeFamily.id, activeProfile.id),
      repository.listAppointments(activeFamily.id, activeProfile.id),
      repository.listExamResults(activeFamily.id, activeProfile.id),
      repository.listFamilyHistory(activeFamily.id, activeProfile.id)
    ])
      .then(([meds, vacs, appts, results, fh]) => {
        setMedications(meds);
        setVaccines(vacs);
        setAppointments(appts);
        setExamResults(results);
        setFamilyHistory(fh);
      })
      .finally(() => setLoading(false));
  }, [activeFamily, activeProfile, repository]);

  if (!activeProfile) {
    return (
      <div className="card-surface space-y-4 p-8 text-center">
        <h1 className="text-xl font-bold">Vamos começar! Cadastre o primeiro perfil de saúde</h1>
        <p className="mx-auto max-w-md text-sm text-slate-600 dark:text-slate-300">
          Você pode organizar apenas o seu próprio histórico ou cadastrar também filhos, pais idosos
          e outros familiares.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-1">
          <Link href="/perfil?preset=self" className="btn-primary">
            <UserRound className="h-4 w-4" />
            Cadastrar meu perfil
          </Link>
          <Link href="/perfil?preset=dependent" className="btn-secondary">
            <UsersRound className="h-4 w-4" />
            Cadastrar familiar ou dependente
          </Link>
        </div>
      </div>
    );
  }

  const activeMeds = medications.filter((m) => m.isActive);
  const { pendingOrUpcoming } = groupVaccines(vaccines);
  const outOfRange = examResults.filter((r) => r.isOutOfRange).slice(-3).reverse();
  const upcomingAppts = appointments
    .filter((a) => a.status === "scheduled")
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Card Fixo de Resumo Clínico — Modo Consulta Rápida (FR-006) */}
      <section className="card-surface border-l-4 border-l-teal-600 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700 dark:bg-teal-950 dark:text-teal-300">
                Modo Consulta Rápida
              </span>
              <span className="text-xs text-slate-500">{activeProfile.relationship}</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight">
              {activeProfile.name}{" "}
              <span className="text-base font-normal text-slate-500">
                • {formatAgeLabel(activeProfile.birthDate)}
              </span>
            </h1>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800">
                <Droplets className="h-3.5 w-3.5 text-rose-500" />
                Tipo sanguíneo: {activeProfile.bloodType}
              </span>

              {activeProfile.allergies.length > 0 ? (
                activeProfile.allergies.map((allergy) => (
                  <span
                    key={allergy}
                    className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-3 py-1 text-xs font-semibold text-white shadow-sm"
                  >
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Alergia: {allergy}
                  </span>
                ))
              ) : (
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  Sem alergias registradas
                </span>
              )}
            </div>

            {activeProfile.chronicConditions.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {activeProfile.chronicConditions.map((cond) => (
                  <span
                    key={cond}
                    className="rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800 dark:bg-teal-950/70 dark:text-teal-200"
                  >
                    {cond}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {activeProfile.profileType === "child" && (
              <Link href="/vacinas" className="btn-secondary text-xs">
                <Syringe className="h-4 w-4 text-teal-600" />
                Vacinas
              </Link>
            )}
            <Link href="/perfil" className="btn-secondary text-xs">
              <UserRound className="h-4 w-4" />
              Ver Ficha Completa
            </Link>
            <Link href="/dossie" className="btn-primary text-xs">
              <FileHeart className="h-4 w-4" />
              Resumo / Dossiê PDF
            </Link>
          </div>
        </div>
      </section>

      {loading ? (
        <p className="text-sm text-slate-500">Atualizando indicadores do perfil...</p>
      ) : (
        <>
          {/* Alertas Passivos: Medicações Ativas + Vacinas Pendentes + Biomarcadores */}
          <div className="grid gap-4 md:grid-cols-3">
            <section className="card-surface flex flex-col justify-between p-4">
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-sm font-semibold">
                    <Pill className="h-4 w-4 text-teal-600" />
                    Medicações Ativas
                  </h2>
                  <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-700 dark:bg-teal-950 dark:text-teal-300">
                    {activeMeds.length}
                  </span>
                </div>
                {activeMeds.length === 0 ? (
                  <div className="mt-3 space-y-2">
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Nenhuma medicação em uso atual.
                    </p>
                    <Link
                      href="/medicacoes?novo=1"
                      className="inline-flex items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800 hover:bg-teal-100 dark:border-teal-900 dark:bg-teal-950/50 dark:text-teal-300"
                    >
                      + Adicionar medicação
                    </Link>
                  </div>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {activeMeds.slice(0, 4).map((med) => (
                      <li key={med.id} className="rounded-xl bg-slate-50 p-2.5 text-xs dark:bg-slate-800/60">
                        <p className="font-semibold">{med.name}</p>
                        <p className="text-slate-500">
                          {med.dosage} • {med.frequency}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <Link
                href="/medicacoes"
                className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
              >
                Ver todas as medicações <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </section>

            <section className="card-surface flex flex-col justify-between p-4">
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-sm font-semibold">
                    <Syringe className="h-4 w-4 text-teal-600" />
                    Vacinas Pendentes / Próximas
                  </h2>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      pendingOrUpcoming.length > 0
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200"
                        : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                    }`}
                  >
                    {pendingOrUpcoming.length}
                  </span>
                </div>
                {pendingOrUpcoming.length === 0 ? (
                  <div className="mt-3 space-y-2">
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Nenhuma dose pendente ou prevista nos próximos 30 dias.
                    </p>
                    <Link
                      href="/vacinas?novo=1"
                      className="inline-flex items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800 hover:bg-teal-100 dark:border-teal-900 dark:bg-teal-950/50 dark:text-teal-300"
                    >
                      + Registrar vacina
                    </Link>
                  </div>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {pendingOrUpcoming.slice(0, 3).map((vac) => (
                      <li
                        key={vac.id}
                        className="rounded-xl border border-amber-200/70 bg-amber-50/70 p-2.5 text-xs dark:border-amber-900 dark:bg-amber-950/30"
                      >
                        <p className="font-semibold">{vac.name}</p>
                        <p className="text-slate-600 dark:text-slate-300">
                          {vac.dose} • Próxima: {formatDatePtBr(vac.nextDoseDate)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <Link
                href="/vacinas"
                className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
              >
                Abrir carteira de vacinação <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </section>

            <section className="card-surface flex flex-col justify-between p-4">
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-sm font-semibold">
                    <TrendingUp className="h-4 w-4 text-teal-600" />
                    Exames Alterados
                  </h2>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      outOfRange.length > 0
                        ? "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-200"
                        : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                    }`}
                  >
                    {outOfRange.length}
                  </span>
                </div>
                {outOfRange.length === 0 ? (
                  <div className="mt-3 space-y-2">
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Nenhum resultado recente fora da faixa de referência.
                    </p>
                    <Link
                      href="/exames?novo=1"
                      className="inline-flex items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800 hover:bg-teal-100 dark:border-teal-900 dark:bg-teal-950/50 dark:text-teal-300"
                    >
                      + Cadastrar exame
                    </Link>
                  </div>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {outOfRange.map((res) => (
                      <li
                        key={res.id}
                        className="rounded-xl border border-rose-200/70 bg-rose-50/70 p-2.5 text-xs dark:border-rose-900 dark:bg-rose-950/30"
                      >
                        <p className="font-semibold">
                          {res.biomarkerStandardName}: {res.valueNumeric ?? res.valueText} {res.unit}
                        </p>
                        <p className="text-slate-600 dark:text-slate-300">
                          Ref.: {res.refMin ?? "—"} a {res.refMax ?? "—"} • {formatDatePtBr(res.measuredAt)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <Link
                href="/exames"
                className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
              >
                Ver exames e gráficos <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </section>
          </div>

          {/* Área Secundária: Próximas Consultas + Resumo Compacto de Histórico Familiar (FR-018a) */}
          <div className="mb-12 grid gap-4 md:grid-cols-2 lg:mb-0">
            <section className="card-surface p-4">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-semibold">
                  <Calendar className="h-4 w-4 text-teal-600" />
                  Próximas Consultas
                </h2>
                <Link href="/consultas" className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-400">
                  Ver agenda
                </Link>
              </div>
              {upcomingAppts.length === 0 ? (
                <div className="mt-3 space-y-2">
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Nenhuma consulta agendada.
                  </p>
                  <Link
                    href="/consultas?novo=1"
                    className="inline-flex items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800 hover:bg-teal-100 dark:border-teal-900 dark:bg-teal-950/50 dark:text-teal-300"
                  >
                    + Agendar consulta
                  </Link>
                </div>
              ) : (
                <ul className="mt-3 space-y-2">
                  {upcomingAppts.map((appt) => (
                    <li
                      key={appt.id}
                      className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800/60"
                    >
                      <div>
                        <p className="font-semibold">{appt.reason}</p>
                        <p className="text-slate-500">
                          {appt.professionalName || "Especialista não vinculado"} • {appt.location || "Local não informado"}
                        </p>
                      </div>
                      <span className="shrink-0 font-medium text-teal-700 dark:text-teal-400">
                        {formatDatePtBr(appt.startsAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card-surface p-4">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-semibold">
                  <UsersRound className="h-4 w-4 text-teal-600" />
                  Histórico Familiar (Antecedentes)
                </h2>
                <Link
                  href="/historico-familiar"
                  className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
                >
                  Abrir completo ({familyHistory.length})
                </Link>
              </div>
              {familyHistory.length === 0 ? (
                <p className="mt-3 text-xs text-slate-500">
                  Nenhum antecedente hereditário registrado para este perfil.
                </p>
              ) : (
                <div className="mt-3 flex flex-wrap gap-2">
                  {familyHistory.slice(0, 6).map((item) => (
                    <Link
                      key={item.id}
                      href="/historico-familiar"
                      className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:border-teal-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      {item.conditionLabel} ({item.kinshipDegree})
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
