"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Building2, Pencil, Plus, Trash2 } from "lucide-react";
import { DEFAULT_LABS, type Lab } from "@saude-familiar/core";
import { useApp } from "@/lib/app-context";

const LAB_TYPE_LABELS: Record<Lab["type"], string> = {
  lab: "Laboratório",
  imaging_center: "Centro de Imagem",
  hospital: "Hospital",
  clinic: "Clínica"
};

export default function LaboratoriosPage() {
  const { user, repository, activeFamily } = useApp();
  const [labs, setLabs] = useState<Lab[]>([]);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState("");
  const [type, setType] = useState<Lab["type"]>("lab");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadLabs = useCallback(async () => {
    if (!activeFamily) return;
    setLabs(await repository.listLabs(activeFamily.id));
  }, [activeFamily, repository]);

  useEffect(() => {
    void loadLabs();
  }, [loadLabs]);

  if (!user || !activeFamily) return null;

  function resetForm() {
    setEditingId(undefined);
    setName("");
    setType("lab");
    setPhone("");
    setAddress("");
    setNotes("");
  }

  function startEdit(lab: Lab) {
    setEditingId(lab.id);
    setName(lab.name);
    setType(lab.type);
    setPhone(lab.phone || "");
    setAddress(lab.address || "");
    setNotes(lab.notes || "");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !activeFamily || !name.trim()) return;
    await repository.saveLab(
      activeFamily.id,
      {
        id: editingId,
        name: name.trim(),
        type,
        phone: phone.trim() || undefined,
        address: address.trim() || undefined,
        notes: notes.trim()
      },
      user.uid
    );
    resetForm();
    setFeedback("Laboratório/clínica salvo com sucesso.");
    await loadLabs();
  }

  async function handleSeedDefaultLabs() {
    if (!user || !activeFamily) return;
    const existing = new Set(labs.map((l) => l.name.toLowerCase()));
    for (const def of DEFAULT_LABS) {
      if (!existing.has(def.name.toLowerCase())) {
        await repository.saveLab(
          activeFamily.id,
          { name: def.name, type: def.type, notes: "" },
          user.uid
        );
      }
    }
    setFeedback("Laboratórios sugeridos carregados.");
    await loadLabs();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold">Laboratórios e Clínicas</h1>
            <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800 dark:bg-teal-950 dark:text-teal-300">
              Catálogo Global
            </span>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Cadastro global compartilhado entre todos os seus núcleos familiares para padronizar exames e faixas de referência.
          </p>
        </div>
        <button type="button" onClick={handleSeedDefaultLabs} className="btn-secondary text-xs">
          Carregar Sugestões Comuns
        </button>
      </div>

      {feedback && (
        <div className="rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs text-teal-800 dark:border-teal-900 dark:bg-teal-950/50 dark:text-teal-200">
          {feedback}
        </div>
      )}

      <form onSubmit={handleSave} className="card-surface space-y-4 p-5">
        <div className="flex items-center gap-2">
          <Building2 className="h-5 w-5 text-teal-600" />
          <h2 className="text-base font-semibold">
            {editingId ? "Editar Laboratório / Clínica" : "Adicionar Laboratório / Clínica"}
          </h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium">Nome *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Fleury, Sabin, Delboni..."
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Tipo</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as Lab["type"])}
              className="input-field"
            >
              <option value="lab">Laboratório</option>
              <option value="imaging_center">Centro de Imagem</option>
              <option value="hospital">Hospital</option>
              <option value="clinic">Clínica</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Telefone</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="input-field"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium">Endereço / Unidade</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="input-field"
            />
          </div>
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
        <div className="flex justify-end gap-2">
          {editingId && (
            <button type="button" onClick={resetForm} className="btn-secondary">
              Cancelar
            </button>
          )}
          <button type="submit" className="btn-primary">
            <Plus className="h-4 w-4" />
            {editingId ? "Salvar Alterações" : "Adicionar"}
          </button>
        </div>
      </form>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {labs.map((lab) => (
          <article key={lab.id} className="card-surface flex items-start justify-between gap-2 p-4">
            <div>
              <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-700 dark:bg-teal-950 dark:text-teal-300">
                {LAB_TYPE_LABELS[lab.type]}
              </span>
              <h3 className="mt-1 text-sm font-semibold">{lab.name}</h3>
              {lab.address && <p className="text-xs text-slate-500">{lab.address}</p>}
              {lab.phone && <p className="text-xs text-slate-500">{lab.phone}</p>}
              {lab.notes && <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{lab.notes}</p>}
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => startEdit(lab)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-teal-50 hover:text-teal-700"
                title="Editar laboratório"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={async () => {
                  await repository.deleteLab(activeFamily.id, lab.id, user.uid);
                  await loadLabs();
                }}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                title="Remover laboratório"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
