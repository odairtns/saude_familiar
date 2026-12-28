"use client";

import React, { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import {
  DENTAL_SPECIALTIES,
  MEDICAL_SPECIALTIES,
  REGISTRY_TYPES,
  THERAPY_SPECIALTIES,
  type Lab,
  type Professional
} from "@saude-familiar/core";
import { useApp } from "@/lib/app-context";

interface ProfessionalSelectProps {
  valueId?: string;
  onChange: (professional: { id?: string; name?: string }) => void;
  label?: string;
}

export function ProfessionalSelect({
  valueId,
  onChange,
  label = "Médico / Especialista Responsável"
}: ProfessionalSelectProps) {
  const { user, repository, activeFamily } = useApp();
  const [items, setItems] = useState<Professional[]>([]);
  const [modalOpen, setModalOpen] = useState(false);

  const [category, setCategory] = useState<Professional["category"]>("medical");
  const [name, setName] = useState("");
  const [specialty, setSpecialty] = useState<string>("Pediatra");
  const [customSpecialty, setCustomSpecialty] = useState("");
  const [registryType, setRegistryType] = useState<(typeof REGISTRY_TYPES)[number]>("CRM");
  const [registryNumber, setRegistryNumber] = useState("");
  const [saving, setSaving] = useState(false);
  const [quickError, setQuickError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeFamily) return;
    void repository.listProfessionals(activeFamily.id).then(setItems);
  }, [activeFamily, repository]);

  const specialtyOptions =
    category === "medical"
      ? MEDICAL_SPECIALTIES
      : category === "therapy"
        ? THERAPY_SPECIALTIES
        : DENTAL_SPECIALTIES;

  async function handleQuickCreate() {
    if (!user || !activeFamily) return;
    if (!name.trim()) {
      setQuickError("Informe o nome do profissional.");
      return;
    }
    if (specialty === "Outra" && !customSpecialty.trim()) {
      setQuickError("Informe a especialidade.");
      return;
    }
    setQuickError(null);
    setSaving(true);
    try {
      const finalSpecialty =
        specialty === "Outra" && customSpecialty.trim() ? customSpecialty.trim() : specialty;
      const created = await repository.saveProfessional(
        activeFamily.id,
        {
          category,
          name: name.trim(),
          specialty: finalSpecialty,
          registryType,
          registryNumber: registryNumber.trim() || undefined,
          notes: ""
        },
        user.uid
      );
      setItems((prev) => [...prev, created]);
      onChange({ id: created.id, name: created.name });
      setModalOpen(false);
      setName("");
      setRegistryNumber("");
      setCustomSpecialty("");
    } catch (err) {
      setQuickError(
        err instanceof Error ? err.message : "Não foi possível salvar o profissional."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <label className="text-xs font-medium">{label}</label>
        <button
          type="button"
          onClick={() => {
            setQuickError(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
        >
          <Plus className="h-3 w-3" />
          Novo profissional
        </button>
      </div>
      <select
        value={valueId || ""}
        onChange={(e) => {
          const found = items.find((p) => p.id === e.target.value);
          onChange({ id: found?.id, name: found?.name });
        }}
        className="input-field"
      >
        <option value="">Não vinculado</option>
        {items.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name} — {p.specialty}
            {p.registryNumber ? ` (${p.registryType || "Reg"} ${p.registryNumber})` : ""}
          </option>
        ))}
      </select>

      {modalOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
          onClick={(e) => e.stopPropagation()}
        >
          <div
            role="dialog"
            aria-label="Cadastro Rápido de Profissional"
            className="card-surface w-full max-w-md space-y-4 p-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Cadastro Rápido de Profissional</h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <div className="space-y-3">
              {quickError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-2 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
                  {quickError}
                </div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={category}
                  onChange={(e) => {
                    const next = e.target.value as Professional["category"];
                    setCategory(next);
                    if (next === "medical") {
                      setSpecialty("Pediatra");
                      setRegistryType("CRM");
                    } else if (next === "therapy") {
                      setSpecialty("Fonoaudiologia");
                      setRegistryType("CRFa");
                    } else {
                      setSpecialty("Dentista Clínico Geral");
                      setRegistryType("CRO");
                    }
                  }}
                  className="input-field"
                >
                  <option value="medical">Médico</option>
                  <option value="therapy">Terapeuta</option>
                  <option value="dental">Odontologia / Dentista</option>
                </select>
                <select
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  className="input-field"
                >
                  {specialtyOptions.map((sp) => (
                    <option key={sp} value={sp}>
                      {sp}
                    </option>
                  ))}
                </select>
              </div>
              {specialty === "Outra" && (
                <input
                  type="text"
                  value={customSpecialty}
                  onChange={(e) => setCustomSpecialty(e.target.value)}
                  placeholder="Informe a especialidade"
                  className="input-field"
                />
              )}
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    e.stopPropagation();
                    void handleQuickCreate();
                  }
                }}
                placeholder="Nome do profissional (ex.: Dra. Mariana)"
                className="input-field"
              />
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={registryType}
                  onChange={(e) =>
                    setRegistryType(e.target.value as (typeof REGISTRY_TYPES)[number])
                  }
                  className="input-field"
                >
                  {REGISTRY_TYPES.map((rt) => (
                    <option key={rt} value={rt}>
                      {rt}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={registryNumber}
                  onChange={(e) => setRegistryNumber(e.target.value)}
                  placeholder="Número do conselho"
                  className="input-field col-span-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-secondary"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={(e) => {
                    e.stopPropagation();
                    void handleQuickCreate();
                  }}
                  className="btn-primary"
                >
                  {saving ? "Salvando..." : "Salvar e Selecionar"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface LabSelectProps {
  valueId?: string;
  onChange: (lab: { id?: string; name?: string }) => void;
  label?: string;
}

export function LabSelect({
  valueId,
  onChange,
  label = "Laboratório / Clínica Padronizado"
}: LabSelectProps) {
  const { user, repository, activeFamily } = useApp();
  const [items, setItems] = useState<Lab[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<Lab["type"]>("lab");
  const [saving, setSaving] = useState(false);
  const [quickError, setQuickError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeFamily) return;
    void repository.listLabs(activeFamily.id).then(setItems);
  }, [activeFamily, repository]);

  async function handleQuickCreate() {
    if (!user || !activeFamily) return;
    if (!name.trim()) {
      setQuickError("Informe o nome do laboratório ou clínica.");
      return;
    }
    setQuickError(null);
    setSaving(true);
    try {
      const created = await repository.saveLab(
        activeFamily.id,
        { name: name.trim(), type, notes: "" },
        user.uid
      );
      setItems((prev) => {
        const exists = prev.some((l) => l.id === created.id);
        const next = exists
          ? prev.map((l) => (l.id === created.id ? created : l))
          : [...prev, created];
        return next.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
      });
      onChange({ id: created.id, name: created.name });
      setModalOpen(false);
      setName("");
    } catch (err) {
      setQuickError(
        err instanceof Error ? err.message : "Não foi possível salvar o laboratório."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <label className="text-xs font-medium">{label}</label>
        <button
          type="button"
          onClick={() => {
            setQuickError(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
        >
          <Plus className="h-3 w-3" />
          Novo laboratório
        </button>
      </div>
      <select
        value={valueId || ""}
        onChange={(e) => {
          const found = items.find((l) => l.id === e.target.value);
          onChange({ id: found?.id, name: found?.name });
        }}
        className="input-field"
      >
        <option value="">Não informado</option>
        {items.map((l) => (
          <option key={l.id} value={l.id}>
            {l.name}
          </option>
        ))}
      </select>

      {modalOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
          onClick={(e) => e.stopPropagation()}
        >
          <div
            role="dialog"
            aria-label="Cadastro Rápido de Laboratório"
            className="card-surface w-full max-w-sm space-y-4 p-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Cadastro Rápido de Laboratório</h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <div className="space-y-3">
              {quickError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-2 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
                  {quickError}
                </div>
              )}
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    e.stopPropagation();
                    void handleQuickCreate();
                  }
                }}
                placeholder="Nome (ex.: Delboni, Fleury, Sabin...)"
                className="input-field"
              />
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
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-secondary"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={(e) => {
                    e.stopPropagation();
                    void handleQuickCreate();
                  }}
                  className="btn-primary"
                >
                  {saving ? "Salvando..." : "Salvar e Selecionar"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
