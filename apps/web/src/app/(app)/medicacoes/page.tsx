"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Clock, Pencil, Plus, Trash2 } from "lucide-react";
import {
  formatDatePtBr,
  formatDateTimePtBr,
  type HealthDocument,
  type Medication
} from "@saude-familiar/core";
import { DocumentUploader } from "@/components/documents/document-uploader";
import { ProfessionalSelect } from "@/components/selectors/entity-selectors";
import { useApp } from "@/lib/app-context";

export default function MedicacoesPage() {
  const { user, repository, activeFamily, activeProfile } = useApp();
  const [meds, setMeds] = useState<Medication[]>([]);
  const [documents, setDocuments] = useState<HealthDocument[]>([]);
  const [tab, setTab] = useState<"active" | "history">("active");
  const [showForm, setShowForm] = useState(false);

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState("");
  const [dosage, setDosage] = useState("");
  const [frequency, setFrequency] = useState("");
  const [reason, setReason] = useState("");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [professionalId, setProfessionalId] = useState<string | undefined>();
  const [professionalName, setProfessionalName] = useState<string | undefined>();
  const [sideEffects, setSideEffects] = useState("");
  const [notes, setNotes] = useState("");

  const loadAll = useCallback(async () => {
    if (!activeFamily || !activeProfile) return;
    const [list, docs] = await Promise.all([
      repository.listMedications(activeFamily.id, activeProfile.id),
      repository.listDocuments(activeFamily.id, activeProfile.id)
    ]);
    setMeds(list);
    setDocuments(docs);
  }, [activeFamily, activeProfile, repository]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("novo") === "1"
    ) {
      setShowForm(true);
    }
  }, []);

  if (!user || !activeFamily || !activeProfile) return null;

  function resetForm() {
    setEditingId(undefined);
    setName("");
    setDosage("");
    setFrequency("");
    setReason("");
    setStartDate(new Date().toISOString().slice(0, 10));
    setEndDate("");
    setIsActive(true);
    setProfessionalId(undefined);
    setProfessionalName(undefined);
    setSideEffects("");
    setNotes("");
  }

  function startEdit(med: Medication) {
    setEditingId(med.id);
    setName(med.name);
    setDosage(med.dosage);
    setFrequency(med.frequency);
    setReason(med.reason || "");
    setStartDate(med.startDate);
    setEndDate(med.endDate || "");
    setIsActive(med.isActive);
    setProfessionalId(med.professionalId);
    setProfessionalName(med.professionalName);
    setSideEffects(med.sideEffects || "");
    setNotes(med.notes || "");
    setShowForm(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !activeFamily || !activeProfile) return;
    await repository.saveMedication(
      activeFamily.id,
      {
        id: editingId,
        profileId: activeProfile.id,
        professionalId,
        professionalName,
        name: name.trim(),
        dosage: dosage.trim(),
        frequency: frequency.trim(),
        reason: reason.trim() || undefined,
        startDate,
        endDate: endDate || "",
        isActive,
        sideEffects: sideEffects.trim(),
        notes: notes.trim()
      },
      user.uid
    );
    resetForm();
    setShowForm(false);
    await loadAll();
  }

  const visible = tab === "active" ? meds.filter((m) => m.isActive) : meds;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold">Medicações</h1>
            <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800 dark:bg-teal-950 dark:text-teal-300">
              Para: {activeProfile.name}
            </span>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Controle de medicações em uso, registro da última dose, histórico completo, prescritor e reações adversas.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            resetForm();
            setShowForm((v) => !v);
          }}
          className="btn-primary text-xs"
        >
          <Plus className="h-4 w-4" />
          Nova Medicação
        </button>
      </div>

      {activeProfile.allergies.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
          <span className="font-semibold">Alergias registradas para {activeProfile.name}:</span>
          <span>{activeProfile.allergies.join(", ")}</span>
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSave} className="card-surface space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold">
              {editingId ? "Editar Medicação" : "Cadastrar Medicação"} — {activeProfile.name}
            </h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Medicamento *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-field"
                placeholder={
                  activeProfile.profileType === "child"
                    ? "Ex.: Dipirona Gotas / Amoxicilina"
                    : "Ex.: Levotiroxina Sódica / Losartana"
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Dosagem *</label>
              <input
                type="text"
                required
                value={dosage}
                onChange={(e) => setDosage(e.target.value)}
                className="input-field"
                placeholder={
                  activeProfile.profileType === "child" ? "Ex.: 10 gotas / 5 ml" : "Ex.: 25 mcg / 50 mg"
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Frequência *</label>
              <input
                type="text"
                required
                value={frequency}
                onChange={(e) => setFrequency(e.target.value)}
                className="input-field"
                placeholder={
                  activeProfile.profileType === "child"
                    ? "Ex.: 6/6h se febre ou 12/12h"
                    : "Ex.: 1x ao dia em jejum"
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Motivo / Indicação (opcional)</label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="input-field"
                placeholder={
                  activeProfile.profileType === "child"
                    ? "Ex.: Febre, Otite, Alergia..."
                    : "Ex.: Hipertensão, Hipotireoidismo..."
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Data de Início *</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Data de Término (opcional)</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <ProfessionalSelect
            valueId={professionalId}
            label="Médico Prescritor"
            onChange={(prof) => {
              setProfessionalId(prof.id);
              setProfessionalName(prof.name);
            }}
          />

          <div>
            <label className="mb-1 block text-xs font-medium">
              Reações Adversas Observadas (opcional)
            </label>
            <textarea
              rows={2}
              value={sideEffects}
              onChange={(e) => setSideEffects(e.target.value)}
              className="input-field"
              placeholder="Ex.: Causou sonolência nos primeiros 5 dias"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-teal-600"
              />
              Em uso atualmente
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setShowForm(false);
                }}
                className="btn-secondary"
              >
                Cancelar
              </button>
              <button type="submit" className="btn-primary">
                {editingId ? "Salvar Alterações" : "Salvar Medicação"}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setTab("active")}
          className={`border-b-2 px-4 py-2 text-sm font-medium ${
            tab === "active"
              ? "border-teal-600 text-teal-700 dark:text-teal-400"
              : "border-transparent text-slate-500"
          }`}
        >
          Em Uso ({meds.filter((m) => m.isActive).length})
        </button>
        <button
          type="button"
          onClick={() => setTab("history")}
          className={`border-b-2 px-4 py-2 text-sm font-medium ${
            tab === "history"
              ? "border-teal-600 text-teal-700 dark:text-teal-400"
              : "border-transparent text-slate-500"
          }`}
        >
          Histórico Completo ({meds.length})
        </button>
      </div>

      {visible.length === 0 ? (
        <div className="card-surface p-8 text-center text-sm text-slate-500">
          Nenhuma medicação registrada nesta visualização.
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((med) => (
            <article key={med.id} className="card-surface space-y-2 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold">{med.name}</h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        med.isActive
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {med.isActive ? "Em Uso" : "Encerrada"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {med.dosage} • {med.frequency} • {formatDatePtBr(med.startDate)} –{" "}
                    {med.endDate ? formatDatePtBr(med.endDate) : "Atual"}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {med.reason ? `Motivo: ${med.reason}` : ""}
                    {med.reason && med.professionalName ? " • " : ""}
                    {med.professionalName ? `Prescritor: ${med.professionalName}` : ""}
                  </p>
                  {med.lastDoseTakenAt && (
                    <p className="mt-1 inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                      <Clock className="h-3 w-3" />
                      Última dose: {formatDateTimePtBr(med.lastDoseTakenAt)} por{" "}
                      {med.lastDoseRecordedBy || "Responsável"}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {med.isActive && (
                    <button
                      type="button"
                      onClick={async () => {
                        await repository.recordMedicationDose(
                          activeFamily.id,
                          med.id,
                          user.uid,
                          user.displayName
                        );
                        await loadAll();
                      }}
                      className="btn-primary py-1 text-xs"
                    >
                      <Clock className="h-3.5 w-3.5" />
                      Registrar dose tomada
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => startEdit(med)}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    title="Editar medicação"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await repository.saveMedication(
                        activeFamily.id,
                        {
                          ...med,
                          isActive: !med.isActive,
                          endDate: med.isActive ? new Date().toISOString().slice(0, 10) : ""
                        },
                        user.uid
                      );
                      await loadAll();
                    }}
                    className="btn-secondary py-1 text-xs"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {med.isActive ? "Encerrar" : "Reativar"}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await repository.deleteMedication(activeFamily.id, med.id, user.uid);
                      await loadAll();
                    }}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                    title="Excluir medicação"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Excluir
                  </button>
                </div>
              </div>

              {med.sideEffects && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-2.5 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <p className="font-semibold">Reações Adversas</p>
                    <p>{med.sideEffects}</p>
                  </div>
                </div>
              )}

              <DocumentUploader
                relatedCollection="medications"
                relatedId={med.id}
                documents={documents}
                onChanged={loadAll}
              />
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
