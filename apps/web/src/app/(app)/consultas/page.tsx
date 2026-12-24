"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CalendarPlus, Download, Pencil, Plus, Trash2 } from "lucide-react";
import { formatDatePtBr, type Appointment, type HealthDocument } from "@saude-familiar/core";
import { DocumentUploader } from "@/components/documents/document-uploader";
import { ProfessionalSelect } from "@/components/selectors/entity-selectors";
import { useApp } from "@/lib/app-context";

function formatCalendarStamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function buildGoogleCalendarUrl(appt: Appointment, profileName: string): string {
  const start = new Date(appt.startsAt);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const title = `Consulta (${profileName}): ${appt.reason}`;
  const details = [
    appt.professionalName ? `Especialista: ${appt.professionalName}` : "",
    appt.conductSummary ? `Anotações: ${appt.conductSummary}` : ""
  ]
    .filter(Boolean)
    .join("\n");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${formatCalendarStamp(start)}/${formatCalendarStamp(end)}`,
    location: appt.location || "",
    details
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function downloadIcsFile(appt: Appointment, profileName: string): void {
  const start = new Date(appt.startsAt);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const summary = `Consulta (${profileName}): ${appt.reason}`;
  const description = [
    appt.professionalName ? `Especialista: ${appt.professionalName}` : "",
    appt.conductSummary ? `Anotações: ${appt.conductSummary}` : ""
  ]
    .filter(Boolean)
    .join("\\n");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Saude Familiar//Consultas//PT",
    "BEGIN:VEVENT",
    `UID:${appt.id}@saudefamiliar.local`,
    `DTSTAMP:${formatCalendarStamp(new Date())}`,
    `DTSTART:${formatCalendarStamp(start)}`,
    `DTEND:${formatCalendarStamp(end)}`,
    `SUMMARY:${summary}`,
    `LOCATION:${appt.location || ""}`,
    `DESCRIPTION:${description}`,
    "END:VEVENT",
    "END:VCALENDAR"
  ].join("\r\n");

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `consulta-${appt.id}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ConsultasPage() {
  const { user, repository, activeFamily, activeProfile } = useApp();
  const [items, setItems] = useState<Appointment[]>([]);
  const [documents, setDocuments] = useState<HealthDocument[]>([]);
  const [filterStatus, setFilterStatus] = useState<"all" | Appointment["status"]>("all");
  const [showForm, setShowForm] = useState(false);

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [startsAt, setStartsAt] = useState(new Date().toISOString().slice(0, 16));
  const [professionalId, setProfessionalId] = useState<string | undefined>();
  const [professionalName, setProfessionalName] = useState<string | undefined>();
  const [location, setLocation] = useState("");
  const [reason, setReason] = useState("");
  const [conductSummary, setConductSummary] = useState("");
  const [status, setStatus] = useState<Appointment["status"]>("scheduled");
  const [notes, setNotes] = useState("");

  const loadAll = useCallback(async () => {
    if (!activeFamily || !activeProfile) return;
    const [list, docs] = await Promise.all([
      repository.listAppointments(activeFamily.id, activeProfile.id),
      repository.listDocuments(activeFamily.id, activeProfile.id)
    ]);
    setItems(list);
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
    setStartsAt(new Date().toISOString().slice(0, 16));
    setProfessionalId(undefined);
    setProfessionalName(undefined);
    setLocation("");
    setReason("");
    setConductSummary("");
    setStatus("scheduled");
    setNotes("");
  }

  function startEdit(appt: Appointment) {
    setEditingId(appt.id);
    setStartsAt(appt.startsAt.slice(0, 16));
    setProfessionalId(appt.professionalId);
    setProfessionalName(appt.professionalName);
    setLocation(appt.location || "");
    setReason(appt.reason);
    setConductSummary(appt.conductSummary || "");
    setStatus(appt.status);
    setNotes(appt.notes || "");
    setShowForm(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !activeFamily || !activeProfile) return;
    await repository.saveAppointment(
      activeFamily.id,
      {
        id: editingId,
        profileId: activeProfile.id,
        professionalId,
        professionalName,
        startsAt,
        location: location.trim(),
        reason: reason.trim(),
        conductSummary: conductSummary.trim(),
        status,
        notes: notes.trim()
      },
      user.uid
    );
    resetForm();
    setShowForm(false);
    await loadAll();
  }

  const visible = items.filter((a) => filterStatus === "all" || a.status === filterStatus);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Consultas e Atendimentos</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Linha do tempo cronológica de consultas médicas e sessões terapêuticas, com exportação para calendário.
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
          Nova Consulta
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="card-surface space-y-4 p-5">
          <h2 className="text-base font-semibold">
            {editingId ? "Editar Consulta" : "Registrar Consulta"}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Data e Hora *</label>
              <input
                type="datetime-local"
                required
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                className="input-field"
              />
            </div>
            <ProfessionalSelect
              valueId={professionalId}
              onChange={(prof) => {
                setProfessionalId(prof.id);
                setProfessionalName(prof.name);
              }}
            />
            <div>
              <label className="mb-1 block text-xs font-medium">Motivo / Queixa *</label>
              <input
                type="text"
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="input-field"
                placeholder="Ex.: Retorno para revisão de exames"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as Appointment["status"])}
                className="input-field"
              >
                <option value="scheduled">Agendada</option>
                <option value="completed">Concluída</option>
                <option value="canceled">Cancelada</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Local / Clínica</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Anotações</label>
            <textarea
              rows={3}
              value={conductSummary}
              onChange={(e) => setConductSummary(e.target.value)}
              className="input-field"
              placeholder="Anotações da consulta, orientações ou próximos passos"
            />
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
              {editingId ? "Salvar Alterações" : "Salvar Consulta"}
            </button>
          </div>
        </form>
      )}

      <div className="flex gap-2">
        {(
          [
            ["all", "Todas"],
            ["scheduled", "Agendadas"],
            ["completed", "Concluídas"],
            ["canceled", "Canceladas"]
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => setFilterStatus(val)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium ${
              filterStatus === val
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
            Nenhuma consulta registrada neste filtro.
          </div>
        ) : (
          visible.map((appt) => (
            <article key={appt.id} className="card-surface space-y-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                      {formatDatePtBr(appt.startsAt)}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {appt.status === "scheduled"
                        ? "Agendada"
                        : appt.status === "completed"
                          ? "Concluída"
                          : "Cancelada"}
                    </span>
                  </div>
                  <h3 className="mt-1 text-base font-semibold">{appt.reason}</h3>
                  <p className="text-xs text-slate-500">
                    {appt.professionalName || "Especialista não vinculado"}
                    {appt.location ? ` • ${appt.location}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => startEdit(appt)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-teal-50 hover:text-teal-700"
                    title="Editar consulta e anotações"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await repository.deleteAppointment(activeFamily.id, appt.id, user.uid);
                      await loadAll();
                    }}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Excluir consulta"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {appt.conductSummary && (
                <p className="whitespace-pre-line text-sm text-slate-600 dark:text-slate-300">
                  {appt.conductSummary}
                </p>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <a
                  href={buildGoogleCalendarUrl(appt, activeProfile.name)}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary py-1 text-xs"
                >
                  <CalendarPlus className="h-3.5 w-3.5 text-teal-600" />
                  Google Calendar
                </a>
                <button
                  type="button"
                  onClick={() => downloadIcsFile(appt, activeProfile.name)}
                  className="btn-secondary py-1 text-xs"
                >
                  <Download className="h-3.5 w-3.5 text-teal-600" />
                  Baixar .ics (Outlook / Apple)
                </button>
              </div>

              <DocumentUploader
                relatedCollection="appointments"
                relatedId={appt.id}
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
