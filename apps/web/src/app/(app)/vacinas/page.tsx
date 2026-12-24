"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, ShieldAlert, Sparkles, Syringe, Trash2, Upload, X } from "lucide-react";
import {
  ALLOWED_DOCUMENT_MIME_TYPES,
  MAX_DOCUMENT_SIZE_BYTES,
  formatDatePtBr,
  groupVaccines,
  type ExtractedVaccineSuggestion,
  type HealthDocument,
  type Vaccine,
  type VaccineExtractionResponse
} from "@saude-familiar/core";
import { DocumentUploader } from "@/components/documents/document-uploader";
import { useApp } from "@/lib/app-context";

export default function VacinasPage() {
  const { user, isDemo, repository, activeFamily, activeProfile, getIdToken } = useApp();
  const [vaccines, setVaccines] = useState<Vaccine[]>([]);
  const [documents, setDocuments] = useState<HealthDocument[]>([]);
  const [showForm, setShowForm] = useState(false);

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState("");
  const [dose, setDose] = useState("");
  const [appliedDate, setAppliedDate] = useState("");
  const [nextDoseDate, setNextDoseDate] = useState("");
  const [lot, setLot] = useState("");
  const [manufacturer, setManufacturer] = useState("");
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");

  // Modal de importação de carteirinha de vacinação (FR-016)
  const [importOpen, setImportOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importConsent, setImportConsent] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [importWarning, setImportWarning] = useState<string | null>(null);
  const [extractedRows, setExtractedRows] = useState<ExtractedVaccineSuggestion[]>([]);
  const [savingBatch, setSavingBatch] = useState(false);

  const loadAll = useCallback(async () => {
    if (!activeFamily || !activeProfile) return;
    const [vList, docs] = await Promise.all([
      repository.listVaccines(activeFamily.id, activeProfile.id),
      repository.listDocuments(activeFamily.id, activeProfile.id)
    ]);
    setVaccines(vList);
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
    setDose("");
    setAppliedDate("");
    setNextDoseDate("");
    setLot("");
    setManufacturer("");
    setLocation("");
    setNotes("");
  }

  function startEdit(vac: Vaccine) {
    setEditingId(vac.id);
    setName(vac.name);
    setDose(vac.dose);
    setAppliedDate(vac.appliedDate || "");
    setNextDoseDate(vac.nextDoseDate || "");
    setLot(vac.lot || "");
    setManufacturer(vac.manufacturer || "");
    setLocation(vac.location || "");
    setNotes(vac.notes || "");
    setShowForm(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !activeFamily || !activeProfile) return;
    await repository.saveVaccine(
      activeFamily.id,
      {
        id: editingId,
        profileId: activeProfile.id,
        name: name.trim(),
        dose: dose.trim(),
        appliedDate: appliedDate || "",
        nextDoseDate: nextDoseDate || "",
        lot: lot.trim() || undefined,
        manufacturer: manufacturer.trim() || undefined,
        location: location.trim() || undefined,
        notes: notes.trim()
      },
      user.uid
    );
    resetForm();
    setShowForm(false);
    await loadAll();
  }

  async function handleExtractCard() {
    if (!importFile) {
      setImportWarning("Selecione a foto ou PDF da carteirinha de vacinação.");
      return;
    }
    if (!importConsent) {
      setImportWarning("Confirme a ciência de privacidade antes de iniciar a leitura assistida.");
      return;
    }
    if (importFile.size > MAX_DOCUMENT_SIZE_BYTES) {
      setImportWarning("O arquivo excede o limite de 10 MB.");
      return;
    }
    if (!(ALLOWED_DOCUMENT_MIME_TYPES as readonly string[]).includes(importFile.type)) {
      setImportWarning("Formato inválido. Utilize PDF, JPG, PNG ou WebP.");
      return;
    }

    setImportWarning(null);
    setExtracting(true);
    try {
      let data: VaccineExtractionResponse;
      if (isDemo) {
        data = {
          warnings: [
            "Modo Demonstração ativo: vacinas abaixo são fictícias apenas para ilustrar a importação em lote. Com Firebase + GEMINI_API_KEY configurados, sua imagem real será lida automaticamente."
          ],
          vaccines: [
            {
              name: "Pentavalente (DTP+Hib+HB)",
              dose: "1ª dose",
              appliedDate: "2022-07-14",
              nextDoseDate: "",
              lot: "PNT-2022-1",
              manufacturer: "Bio-Manguinhos",
              location: "UBS Exemplo",
              notes: ""
            },
            {
              name: "Pneumocócica 10-valente",
              dose: "Reforço",
              appliedDate: "2023-05-20",
              nextDoseDate: "",
              lot: "PNC-2023-8",
              manufacturer: "GSK",
              location: "UBS Exemplo",
              notes: ""
            }
          ]
        };
      } else {
        const token = await getIdToken();
        const form = new FormData();
        form.append("file", importFile);
        form.append("privacyConsent", "true");
        const res = await fetch("/api/vaccines/extract", {
          method: "POST",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          body: form
        });
        const json = await res.json();
        if (!res.ok) {
          setImportWarning(json.error || "Não foi possível ler a imagem. Cadastre manualmente.");
          return;
        }
        data = json as VaccineExtractionResponse;
      }

      if (data.warnings.length > 0) setImportWarning(data.warnings.join(" "));
      setExtractedRows(data.vaccines);
    } finally {
      setExtracting(false);
    }
  }

  async function handleSaveImportedVaccines() {
    if (!user || !activeFamily || !activeProfile) return;
    setSavingBatch(true);
    try {
      for (const row of extractedRows) {
        if (!row.name.trim()) continue;
        await repository.saveVaccine(
          activeFamily.id,
          {
            profileId: activeProfile.id,
            name: row.name.trim(),
            dose: row.dose.trim() || "Dose única",
            appliedDate: row.appliedDate || "",
            nextDoseDate: row.nextDoseDate || "",
            lot: row.lot.trim() || undefined,
            manufacturer: row.manufacturer.trim() || undefined,
            location: row.location.trim() || undefined,
            notes: row.notes.trim()
          },
          user.uid
        );
      }
      setImportOpen(false);
      setImportFile(null);
      setExtractedRows([]);
      setImportWarning(null);
      await loadAll();
    } finally {
      setSavingBatch(false);
    }
  }

  const { pendingOrUpcoming, applied } = groupVaccines(vaccines);

  const renderCard = (vac: Vaccine, highlight: boolean) => (
    <article
      key={vac.id}
      className={`card-surface space-y-2 p-4 ${highlight ? "border-l-4 border-l-amber-500" : ""}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold">{vac.name}</h3>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            {vac.dose} • Aplicada: {formatDatePtBr(vac.appliedDate)} • Próxima dose:{" "}
            <strong>{formatDatePtBr(vac.nextDoseDate)}</strong>
          </p>
          <p className="text-xs text-slate-500">
            {vac.manufacturer ? `Fabricante: ${vac.manufacturer}` : ""}
            {vac.lot ? ` • Lote: ${vac.lot}` : ""}
            {vac.location ? ` • Local: ${vac.location}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => startEdit(vac)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-teal-50 hover:text-teal-700"
            title="Editar vacina"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={async () => {
              await repository.deleteVaccine(activeFamily.id, vac.id, user.uid);
              await loadAll();
            }}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
            title="Excluir vacina"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
      {vac.notes && <p className="text-xs text-slate-600 dark:text-slate-300">{vac.notes}</p>}
      <DocumentUploader
        relatedCollection="vaccines"
        relatedId={vac.id}
        documents={documents}
        onChanged={loadAll}
      />
    </article>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Carteira de Vacinação Digital</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Acompanhe doses pendentes/próximas, aplicadas ou importe várias doses pela foto da carteirinha.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="btn-secondary text-xs"
          >
            <Upload className="h-4 w-4" />
            Importar da Carteirinha (Foto/PDF)
          </button>
          <button
            type="button"
            onClick={() => {
              resetForm();
              setShowForm((v) => !v);
            }}
            className="btn-primary text-xs"
          >
            <Plus className="h-4 w-4" />
            Nova Vacina
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="card-surface space-y-4 p-5">
          <h2 className="text-base font-semibold">
            {editingId ? "Editar Imunização" : "Registrar Imunização"}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Vacina *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-field"
                placeholder="Ex.: Tríplice Viral (SCR)"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Dose *</label>
              <input
                type="text"
                required
                value={dose}
                onChange={(e) => setDose(e.target.value)}
                className="input-field"
                placeholder="Ex.: 1ª dose / Reforço"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Data de Aplicação</label>
              <input
                type="date"
                value={appliedDate}
                onChange={(e) => setAppliedDate(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Próxima Dose Prevista</label>
              <input
                type="date"
                value={nextDoseDate}
                onChange={(e) => setNextDoseDate(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Lote</label>
              <input
                type="text"
                value={lot}
                onChange={(e) => setLot(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Fabricante</label>
              <input
                type="text"
                value={manufacturer}
                onChange={(e) => setManufacturer(e.target.value)}
                className="input-field"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium">Unidade / Clínica</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Observações</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="input-field"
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
              {editingId ? "Salvar Alterações" : "Salvar Vacina"}
            </button>
          </div>
        </form>
      )}

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
          <Syringe className="h-4 w-4" />
          Pendentes / Próximas ({pendingOrUpcoming.length})
        </h2>
        {pendingOrUpcoming.length === 0 ? (
          <p className="card-surface p-4 text-xs text-slate-500">Nenhuma dose pendente ou próxima.</p>
        ) : (
          pendingOrUpcoming.map((v) => renderCard(v, true))
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
          Aplicadas ({applied.length})
        </h2>
        {applied.length === 0 ? (
          <p className="card-surface p-4 text-xs text-slate-500">Nenhuma vacina aplicada registrada.</p>
        ) : (
          applied.map((v) => renderCard(v, false))
        )}
      </section>

      {/* Modal de Importação Assistida de Carteirinha */}
      {importOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 pt-6 sm:pt-10">
          <div className="card-surface mb-8 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
              <div>
                <h2 className="text-lg font-bold">Importar Carteirinha de Vacinação</h2>
                <p className="text-xs text-slate-500">
                  Envie uma foto ou PDF da carteirinha para extrair e revisar múltiplas vacinas de uma só vez.
                </p>
              </div>
              <button type="button" onClick={() => setImportOpen(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              <div className="space-y-3 rounded-xl border border-teal-200 bg-teal-50/50 p-4 dark:border-teal-900 dark:bg-teal-950/30">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <input
                    type="file"
                    accept=".pdf,image/jpeg,image/png,image/webp"
                    onChange={(e) => setImportFile(e.target.files?.[0] ?? null)}
                    className="text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleExtractCard}
                    disabled={extracting || !importFile}
                    className="btn-primary text-xs"
                  >
                    <Sparkles className="h-4 w-4" />
                    {extracting ? "Lendo carteirinha..." : "Ler Vacinas com IA"}
                  </button>
                </div>

                <label className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={importConsent}
                    onChange={(e) => setImportConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-600"
                  />
                  <span>
                    <strong>Aviso de Privacidade:</strong> estou ciente de que a imagem/PDF será enviada
                    para extração automatizada (Gemini API) apenas para pré-preencher a lista abaixo para minha revisão.
                  </span>
                </label>

                {importWarning && (
                  <div className="flex items-center gap-2 rounded-lg bg-amber-100/80 p-2 text-xs text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                    <ShieldAlert className="h-4 w-4 shrink-0" />
                    <span>{importWarning}</span>
                  </div>
                )}
              </div>

              {extractedRows.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold">
                    Vacinas Identificadas para Conferência ({extractedRows.length})
                  </h3>
                  {extractedRows.map((row, idx) => (
                    <div
                      key={idx}
                      className="grid gap-2 rounded-xl border border-slate-200 p-3 sm:grid-cols-12 dark:border-slate-800"
                    >
                      <input
                        type="text"
                        value={row.name}
                        onChange={(e) =>
                          setExtractedRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, name: e.target.value } : r))
                          )
                        }
                        placeholder="Vacina"
                        className="input-field py-1 text-xs sm:col-span-4"
                      />
                      <input
                        type="text"
                        value={row.dose}
                        onChange={(e) =>
                          setExtractedRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, dose: e.target.value } : r))
                          )
                        }
                        placeholder="Dose"
                        className="input-field py-1 text-xs sm:col-span-2"
                      />
                      <input
                        type="date"
                        value={row.appliedDate}
                        onChange={(e) =>
                          setExtractedRows((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, appliedDate: e.target.value } : r
                            )
                          )
                        }
                        className="input-field py-1 text-xs sm:col-span-3"
                      />
                      <input
                        type="text"
                        value={row.lot}
                        onChange={(e) =>
                          setExtractedRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, lot: e.target.value } : r))
                          )
                        }
                        placeholder="Lote"
                        className="input-field py-1 text-xs sm:col-span-2"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setExtractedRows((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="flex items-center justify-center text-rose-600 sm:col-span-1"
                        title="Remover linha"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setImportOpen(false)}
                  className="btn-secondary"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={savingBatch || extractedRows.length === 0}
                  onClick={handleSaveImportedVaccines}
                  className="btn-primary"
                >
                  {savingBatch
                    ? "Salvando..."
                    : `Confirmar e Importar (${extractedRows.length})`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
