"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import {
  FAMILY_HISTORY_CONDITIONS,
  FAMILY_LINEAGES,
  KINSHIP_DEGREES,
  getFamilyLineageShortLabel,
  groupFamilyHistoryByKinship,
  inferFamilyLineage,
  resolveFamilyLineage,
  type FamilyHistoryItem,
  type FamilyLineage
} from "@saude-familiar/core";
import { useApp } from "@/lib/app-context";

export default function HistoricoFamiliarPage() {
  const { user, repository, activeFamily, profiles, activeProfile } = useApp();
  const [items, setItems] = useState<FamilyHistoryItem[]>([]);
  const [lineageFilter, setLineageFilter] = useState<"all" | FamilyLineage>("all");
  const [showForm, setShowForm] = useState(false);

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [conditionCode, setConditionCode] = useState<string>("DIABETES");
  const [customCondition, setCustomCondition] = useState("");
  const [kinshipDegree, setKinshipDegree] = useState<string>("Mãe");
  const [customKinship, setCustomKinship] = useState("");
  const [lineage, setLineage] = useState<FamilyLineage>("maternal");
  const [notes, setNotes] = useState("");

  const [copySourceId, setCopySourceId] = useState<string>("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    if (!activeFamily || !activeProfile) return;
    const list = await repository.listFamilyHistory(activeFamily.id, activeProfile.id);
    setItems(list);
  }, [activeFamily, activeProfile, repository]);

  useEffect(() => {
    setCopySourceId("");
    setFeedback(null);
    void loadAll();
  }, [loadAll]);

  if (!user || !activeFamily || !activeProfile) return null;

  const otherProfiles = profiles.filter((p) => p.id !== activeProfile.id);

  function resetForm() {
    setEditingId(undefined);
    setConditionCode("DIABETES");
    setCustomCondition("");
    setKinshipDegree("Mãe");
    setCustomKinship("");
    setLineage("maternal");
    setNotes("");
  }

  function handleKinshipChange(nextKinship: string) {
    setKinshipDegree(nextKinship);
    if (nextKinship !== "Outro") {
      setLineage(inferFamilyLineage(nextKinship));
    }
  }

  function startEdit(item: FamilyHistoryItem) {
    setEditingId(item.id);
    setConditionCode(item.conditionCode);
    setCustomCondition(item.conditionCode === "OUTRA" ? item.conditionLabel : "");
    if ((KINSHIP_DEGREES as readonly string[]).includes(item.kinshipDegree)) {
      setKinshipDegree(item.kinshipDegree);
      setCustomKinship("");
    } else {
      setKinshipDegree("Outro");
      setCustomKinship(item.kinshipDegree);
    }
    setLineage(resolveFamilyLineage(item));
    setNotes(item.notes || "");
    setShowForm(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !activeFamily || !activeProfile) return;
    const found = FAMILY_HISTORY_CONDITIONS.find((c) => c.code === conditionCode);
    const label =
      conditionCode === "OUTRA" && customCondition.trim()
        ? customCondition.trim()
        : (found?.label ?? "Outra");
    const finalKinship =
      kinshipDegree === "Outro" && customKinship.trim() ? customKinship.trim() : kinshipDegree;

    await repository.saveFamilyHistory(
      activeFamily.id,
      {
        id: editingId,
        profileId: activeProfile.id,
        conditionCode,
        conditionLabel: label,
        kinshipDegree: finalKinship,
        lineage,
        notes: notes.trim()
      },
      user.uid
    );
    resetForm();
    setShowForm(false);
    await loadAll();
  }

  async function handleCopyFromProfile() {
    if (!user || !activeFamily || !activeProfile || !copySourceId) return;
    const copied = await repository.copyFamilyHistory(
      activeFamily.id,
      copySourceId,
      activeProfile.id,
      user.uid
    );
    setFeedback(
      copied.length > 0
        ? `${copied.length} antecedente(s) copiado(s) com sucesso (duplicados ignorados).`
        : "Todos os antecedentes do perfil selecionado já existem neste perfil."
    );
    await loadAll();
  }

  const filteredItems = items.filter(
    (item) => lineageFilter === "all" || resolveFamilyLineage(item) === lineageFilter
  );
  const grouped = groupFamilyHistoryByKinship(filteredItems);

  const countByLineage = {
    all: items.length,
    maternal: items.filter((i) => resolveFamilyLineage(i) === "maternal").length,
    paternal: items.filter((i) => resolveFamilyLineage(i) === "paternal").length,
    direct: items.filter((i) => resolveFamilyLineage(i) === "direct").length
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Histórico Familiar</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Antecedentes hereditários de <strong>{activeProfile.name}</strong> agrupados por grau de
            parentesco e ramo da família (materno / paterno).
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
          Novo Antecedente
        </button>
      </div>

      {otherProfiles.length > 0 && (
        <section className="card-surface flex flex-wrap items-center gap-2 p-4">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Reaproveitar entre irmãos:
          </span>
          <select
            value={copySourceId}
            onChange={(e) => setCopySourceId(e.target.value)}
            className="input-field w-auto py-1.5 text-xs"
          >
            <option value="">Selecionar perfil de origem...</option>
            {otherProfiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.relationship})
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!copySourceId}
            onClick={handleCopyFromProfile}
            className="btn-secondary py-1.5 text-xs"
          >
            <Copy className="h-3.5 w-3.5" />
            Copiar histórico familiar de outro perfil
          </button>
        </section>
      )}

      {feedback && (
        <div className="rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs text-teal-800 dark:border-teal-900 dark:bg-teal-950/50 dark:text-teal-200">
          {feedback}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSave} className="card-surface space-y-4 p-5">
          <h2 className="text-base font-semibold">
            {editingId ? "Editar Antecedente Hereditário" : "Registrar Antecedente Hereditário"}
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Condição *</label>
              <select
                value={conditionCode}
                onChange={(e) => setConditionCode(e.target.value)}
                className="input-field"
              >
                {FAMILY_HISTORY_CONDITIONS.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
              {conditionCode === "OUTRA" && (
                <input
                  type="text"
                  required
                  value={customCondition}
                  onChange={(e) => setCustomCondition(e.target.value)}
                  placeholder="Informe a condição"
                  className="input-field mt-2"
                />
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Grau de Parentesco *</label>
              <select
                value={kinshipDegree}
                onChange={(e) => handleKinshipChange(e.target.value)}
                className="input-field"
              >
                {KINSHIP_DEGREES.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
              {kinshipDegree === "Outro" && (
                <input
                  type="text"
                  required
                  value={customKinship}
                  onChange={(e) => setCustomKinship(e.target.value)}
                  placeholder="Ex.: Bisavô, Primo, Tia-avó"
                  className="input-field mt-2"
                />
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Ramo da Família *</label>
              <select
                value={lineage}
                onChange={(e) => setLineage(e.target.value as FamilyLineage)}
                className="input-field"
              >
                {FAMILY_LINEAGES.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Observações</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="input-field"
              placeholder="Detalhes relevantes informados pela família"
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
              {editingId ? "Salvar Alterações" : "Salvar Antecedente"}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ["all", `Todos (${countByLineage.all})`],
            ["maternal", `Lado Materno (${countByLineage.maternal})`],
            ["paternal", `Lado Paterno (${countByLineage.paternal})`],
            ["direct", `Direto / Outros (${countByLineage.direct})`]
          ] as const
        ).map(([val, lbl]) => (
          <button
            key={val}
            type="button"
            onClick={() => setLineageFilter(val)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              lineageFilter === val
                ? "border-teal-600 bg-teal-600 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:border-teal-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {Object.keys(grouped).length === 0 ? (
        <div className="card-surface p-8 text-center text-sm text-slate-500">
          Nenhum antecedente hereditário encontrado para {activeProfile.name} neste filtro.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {Object.entries(grouped).map(([kinship, list]) => {
            const groupLineage = resolveFamilyLineage(list[0]);
            const lineageText = getFamilyLineageShortLabel(groupLineage);
            const alreadyHasLineage = kinship.toLowerCase().includes(lineageText.toLowerCase());
            return (
              <section key={kinship} className="card-surface space-y-3 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                    {kinship}
                  </h2>
                  {!alreadyHasLineage && (
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {lineageText}
                    </span>
                  )}
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {list.map((item) => (
                    <div key={item.id} className="flex items-start justify-between gap-2 py-2.5">
                      <div>
                        <p className="text-sm font-semibold">{item.conditionLabel}</p>
                        {item.notes && (
                          <p className="text-xs text-slate-500 dark:text-slate-400">{item.notes}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          className="rounded-lg p-1 text-slate-400 hover:bg-teal-50 hover:text-teal-700"
                          title="Editar antecedente"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await repository.deleteFamilyHistory(activeFamily.id, item.id, user.uid);
                            await loadAll();
                          }}
                          className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Excluir antecedente"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
