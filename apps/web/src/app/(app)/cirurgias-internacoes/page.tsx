"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  formatDatePtBr,
  type HealthDocument,
  type SurgeryHospitalization
} from "@saude-familiar/core";
import { DocumentUploader } from "@/components/documents/document-uploader";
import { ProfessionalSelect } from "@/components/selectors/entity-selectors";
import { useApp } from "@/lib/app-context";

export default function CirurgiasInternacoesPage() {
  const { user, repository, activeFamily, activeProfile } = useApp();
  const [items, setItems] = useState<SurgeryHospitalization[]>([]);
  const [documents, setDocuments] = useState<HealthDocument[]>([]);
  const [filterType, setFilterType] = useState<"all" | "surgery" | "hospitalization">("all");
  const [showForm, setShowForm] = useState(false);

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [type, setType] = useState<"surgery" | "hospitalization">("surgery");
  const [title, setTitle] = useState("");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState("");
  const [hospital, setHospital] = useState("");
  const [professionalId, setProfessionalId] = useState<string | undefined>();
  const [professionalName, setProfessionalName] = useState<string | undefined>();
  const [reason, setReason] = useState("");
  const [complications, setComplications] = useState("");
  const [summary, setSummary] = useState("");

  const loadAll = useCallback(async () => {
    if (!activeFamily || !activeProfile) return;
    const [list, docs] = await Promise.all([
      repository.listSurgeriesHospitalizations(activeFamily.id, activeProfile.id),
      repository.listDocuments(activeFamily.id, activeProfile.id)
    ]);
    setItems(list);
    setDocuments(docs);
  }, [activeFamily, activeProfile, repository]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  if (!user || !activeFamily || !activeProfile) return null;

  function resetForm() {
    setEditingId(undefined);
    setType("surgery");
    setTitle("");
    setStartDate(new Date().toISOString().slice(0, 10));
    setEndDate("");
    setHospital("");
    setProfessionalId(undefined);
    setProfessionalName(undefined);
    setReason("");
    setComplications("");
    setSummary("");
  }

  function startEdit(rec: SurgeryHospitalization) {
    setEditingId(rec.id);
    setType(rec.type);
    setTitle(rec.title);
    setStartDate(rec.startDate);
    setEndDate(rec.endDate || "");
    setHospital(rec.hospital);
    setProfessionalId(rec.professionalId);
    setProfessionalName(rec.professionalName);
    setReason(rec.reason);
    setComplications(rec.complications || "");
    setSummary(rec.summary || "");
    setShowForm(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !activeFamily || !activeProfile) return;
    await repository.saveSurgeryHospitalization(
      activeFamily.id,
      {
        id: editingId,
        profileId: activeProfile.id,
        professionalId,
        professionalName,
        type,
        title: title.trim(),
        startDate,
        endDate: endDate || "",
        hospital: hospital.trim(),
        reason: reason.trim(),
        complications: complications.trim(),
        summary: summary.trim(),
        notes: ""
      },
      user.uid
    );
    resetForm();
    setShowForm(false);
    await loadAll();
  }

  const visible = items.filter((i) => filterType === "all" || i.type === filterType);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold">Cirurgias e Internações</h1>
            <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800 dark:bg-teal-950 dark:text-teal-300">
              Para: {activeProfile.name}
            </span>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Histórico de eventos cirúrgicos e internações hospitalares com resumos de alta e anexos.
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
          Novo Registro
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="card-surface space-y-4 p-5">
          <h2 className="text-base font-semibold">
            {editingId ? "Editar Cirurgia ou Internação" : "Registrar Cirurgia ou Internação"} —{" "}
            {activeProfile.name}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Tipo *</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as "surgery" | "hospitalization")}
                className="input-field"
              >
                <option value="surgery">Cirurgia / Procedimento</option>
                <option value="hospitalization">Internação Hospitalar</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Título *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="input-field"
                placeholder={
                  activeProfile.profileType === "child"
                    ? "Ex.: Adenoidectomia / Internação por bronquiolite"
                    : "Ex.: Colecistectomia / Cateterismo / Internação clínica"
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Data de Entrada / Procedimento *</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Data de Alta (opcional)</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Hospital / Clínica *</label>
              <input
                type="text"
                required
                value={hospital}
                onChange={(e) => setHospital(e.target.value)}
                className="input-field"
              />
            </div>
            <ProfessionalSelect
              valueId={professionalId}
              label="Médico / Cirurgião Responsável"
              onChange={(prof) => {
                setProfessionalId(prof.id);
                setProfessionalName(prof.name);
              }}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Motivo / Diagnóstico *</label>
            <input
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="input-field"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Complicações (se houver)</label>
              <textarea
                rows={4}
                value={complications}
                onChange={(e) => setComplications(e.target.value)}
                className="input-field"
                placeholder="Descreva intercorrências ou complicações (Enter pula linha)"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Resumo de Alta / Evolução</label>
              <textarea
                rows={4}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="input-field"
                placeholder="Detalhe a evolução clínica e orientações da alta (Enter pula linha)"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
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
              {editingId ? "Salvar Alterações" : "Salvar Registro"}
            </button>
          </div>
        </form>
      )}

      <div className="flex gap-2">
        {(
          [
            ["all", "Todos"],
            ["surgery", "Cirurgias"],
            ["hospitalization", "Internações"]
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => setFilterType(val)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium ${
              filterType === val
                ? "bg-teal-600 text-white"
                : "border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {visible.length === 0 ? (
          <div className="card-surface p-8 text-center text-sm text-slate-500">
            Nenhuma cirurgia ou internação registrada.
          </div>
        ) : (
          visible.map((rec) => (
            <article key={rec.id} className="card-surface space-y-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-700 dark:bg-teal-950 dark:text-teal-300">
                    {rec.type === "surgery" ? "Cirurgia" : "Internação"}
                  </span>
                  <h3 className="mt-1 text-base font-semibold">{rec.title}</h3>
                  <p className="text-xs text-slate-500">
                    {formatDatePtBr(rec.startDate)}
                    {rec.endDate ? ` a ${formatDatePtBr(rec.endDate)}` : ""} • {rec.hospital}
                    {rec.professionalName ? ` • ${rec.professionalName}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => startEdit(rec)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-teal-50 hover:text-teal-700"
                    title="Editar registro"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await repository.deleteSurgeryHospitalization(activeFamily.id, rec.id, user.uid);
                      await loadAll();
                    }}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Excluir registro"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                <strong>Motivo:</strong> {rec.reason}
              </p>
              {rec.summary && (
                <p className="whitespace-pre-line text-xs text-slate-600 dark:text-slate-300">
                  <strong>Resumo:</strong> {rec.summary}
                </p>
              )}
              {rec.complications && (
                <p className="whitespace-pre-line text-xs text-amber-700 dark:text-amber-300">
                  <strong>Complicações:</strong> {rec.complications}
                </p>
              )}
              <DocumentUploader
                relatedCollection="surgeriesHospitalizations"
                relatedId={rec.id}
                documents={documents}
                onChanged={loadAll}
              />
            </article>
          ))
        )}
      </div>
    </div>
  );
}
