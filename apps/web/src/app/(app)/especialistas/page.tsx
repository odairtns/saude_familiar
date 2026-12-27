"use client";

import React, { useCallback, useEffect, useState } from "react";
import { MessageCircle, Pencil, Phone, Plus, Star, Trash2 } from "lucide-react";
import {
  DENTAL_SPECIALTIES,
  MEDICAL_SPECIALTIES,
  REGISTRY_TYPES,
  THERAPY_SPECIALTIES,
  formatDatePtBr,
  type Appointment,
  type Professional
} from "@saude-familiar/core";
import { useApp } from "@/lib/app-context";

function getSpecialtiesForCategory(cat: Professional["category"]): readonly string[] {
  if (cat === "medical") return MEDICAL_SPECIALTIES;
  if (cat === "therapy") return THERAPY_SPECIALTIES;
  return DENTAL_SPECIALTIES;
}

function getCategoryLabel(cat: Professional["category"]): string {
  if (cat === "medical") return "Médico";
  if (cat === "therapy") return "Terapeuta";
  return "Odontologia";
}

export default function EspecialistasPage() {
  const { user, repository, activeFamily, activeProfile } = useApp();
  const [items, setItems] = useState<Professional[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [filterCat, setFilterCat] = useState<"all" | Professional["category"]>("all");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [category, setCategory] = useState<Professional["category"]>("medical");
  const [name, setName] = useState("");
  const [specialty, setSpecialty] = useState<string>("Pediatra");
  const [customSpecialty, setCustomSpecialty] = useState("");
  const [registryType, setRegistryType] = useState<(typeof REGISTRY_TYPES)[number]>("CRM");
  const [registryNumber, setRegistryNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [rating, setRating] = useState<number>(5);
  const [notes, setNotes] = useState("");

  const loadAll = useCallback(async () => {
    if (!activeFamily) return;
    const [profs, appts] = await Promise.all([
      repository.listProfessionals(activeFamily.id),
      activeProfile
        ? repository.listAppointments(activeFamily.id, activeProfile.id)
        : Promise.resolve([])
    ]);
    setItems(profs);
    setAppointments(appts);
  }, [activeFamily, activeProfile, repository]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  if (!user || !activeFamily) return null;

  const specialtyOptions = getSpecialtiesForCategory(category);

  function resetForm() {
    setEditingId(undefined);
    setCategory("medical");
    setName("");
    setSpecialty("Pediatra");
    setCustomSpecialty("");
    setRegistryType("CRM");
    setRegistryNumber("");
    setPhone("");
    setWhatsapp("");
    setEmail("");
    setAddress("");
    setRating(5);
    setNotes("");
  }

  function startEdit(prof: Professional) {
    setEditingId(prof.id);
    setCategory(prof.category);
    setName(prof.name);
    const opts = getSpecialtiesForCategory(prof.category);
    if (opts.includes(prof.specialty)) {
      setSpecialty(prof.specialty);
      setCustomSpecialty("");
    } else {
      setSpecialty("Outra");
      setCustomSpecialty(prof.specialty);
    }
    setRegistryType(prof.registryType ?? "CRM");
    setRegistryNumber(prof.registryNumber || "");
    setPhone(prof.phone || "");
    setWhatsapp(prof.whatsapp || "");
    setEmail(prof.email || "");
    setAddress(prof.address || "");
    setRating(prof.rating ?? 5);
    setNotes(prof.notes || "");
    setShowForm(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !activeFamily) return;
    const finalSpec =
      specialty === "Outra" && customSpecialty.trim() ? customSpecialty.trim() : specialty;
    await repository.saveProfessional(
      activeFamily.id,
      {
        id: editingId,
        category,
        name: name.trim(),
        specialty: finalSpec,
        registryType,
        registryNumber: registryNumber.trim() || undefined,
        phone: phone.trim() || undefined,
        whatsapp: whatsapp.replace(/\D/g, "") || undefined,
        email: email.trim() || "",
        address: address.trim() || undefined,
        rating,
        notes: notes.trim()
      },
      user.uid
    );
    resetForm();
    setShowForm(false);
    await loadAll();
  }

  const filtered = items.filter((p) => {
    if (filterCat !== "all" && p.category !== filterCat) return false;
    if (
      search.trim() &&
      !`${p.name} ${p.specialty}`.toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Diretório de Especialistas</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Médicos, terapeutas e odontologia/dentistas unificados com especialidades pré-preenchidas e histórico de consultas.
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
          Novo Especialista
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="card-surface space-y-4 p-5">
          <h2 className="text-base font-semibold">
            {editingId ? "Editar Especialista" : "Cadastrar Especialista"}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Categoria *</label>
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
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Especialidade *</label>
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
              {specialty === "Outra" && (
                <input
                  type="text"
                  required
                  value={customSpecialty}
                  onChange={(e) => setCustomSpecialty(e.target.value)}
                  placeholder="Digite a especialidade"
                  className="input-field mt-2"
                />
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Nome completo *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Conselho</label>
              <select
                value={registryType}
                onChange={(e) => setRegistryType(e.target.value as (typeof REGISTRY_TYPES)[number])}
                className="input-field"
              >
                {REGISTRY_TYPES.map((rt) => (
                  <option key={rt} value={rt}>
                    {rt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Número do Registro</label>
              <input
                type="text"
                value={registryNumber}
                onChange={(e) => setRegistryNumber(e.target.value)}
                className="input-field"
                placeholder="Ex.: 123456-SP"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Avaliação (1–5)</label>
              <input
                type="number"
                min={1}
                max={5}
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="input-field"
              />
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
            <div>
              <label className="mb-1 block text-xs font-medium">WhatsApp (apenas números c/ DDD)</label>
              <input
                type="text"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                className="input-field"
                placeholder="5511999990000"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">E-mail</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Endereço</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Observações</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="input-field"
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
              {editingId ? "Salvar Alterações" : "Salvar Especialista"}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ["all", "Todos"],
            ["medical", "Médicos"],
            ["therapy", "Terapeutas"],
            ["dental", "Odontologia"]
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => setFilterCat(val)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium ${
              filterCat === val
                ? "bg-teal-600 text-white"
                : "border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            }`}
          >
            {label}
          </button>
        ))}
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nome ou especialidade..."
          className="input-field w-full sm:ml-auto sm:max-w-xs"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((prof) => {
          const linkedAppts = appointments.filter((a) => a.professionalId === prof.id);
          return (
            <article key={prof.id} className="card-surface space-y-3 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-700 dark:bg-teal-950 dark:text-teal-300">
                      {getCategoryLabel(prof.category)}
                    </span>
                    <span className="text-xs font-medium text-slate-500">{prof.specialty}</span>
                  </div>
                  <h3 className="mt-1 text-base font-semibold">{prof.name}</h3>
                  {prof.registryNumber && (
                    <p className="text-xs text-slate-500">
                      {prof.registryType || "Registro"}: {prof.registryNumber}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  {prof.rating && (
                    <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-500">
                      <Star className="h-3.5 w-3.5 fill-amber-400" />
                      {prof.rating}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => startEdit(prof)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-teal-50 hover:text-teal-700"
                    title="Editar especialista"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await repository.deleteProfessional(activeFamily.id, prof.id, user.uid);
                      await loadAll();
                    }}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Excluir especialista"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {prof.address && <p className="text-xs text-slate-500">{prof.address}</p>}
              {prof.notes && <p className="text-xs text-slate-600 dark:text-slate-300">{prof.notes}</p>}

              <div className="flex flex-wrap gap-2">
                {prof.phone && (
                  <a href={`tel:${prof.phone}`} className="btn-secondary py-1 text-xs">
                    <Phone className="h-3.5 w-3.5" />
                    {prof.phone}
                  </a>
                )}
                {prof.whatsapp && (
                  <a
                    href={`https://wa.me/${prof.whatsapp}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary py-1 text-xs text-emerald-700 dark:text-emerald-400"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    WhatsApp
                  </a>
                )}
              </div>

              {linkedAppts.length > 0 && (
                <div className="rounded-xl bg-slate-50 p-2.5 text-xs dark:bg-slate-800/60">
                  <p className="font-semibold text-slate-600 dark:text-slate-300">
                    Consultas vinculadas ({linkedAppts.length})
                  </p>
                  <ul className="mt-1 space-y-0.5 text-slate-500">
                    {linkedAppts.slice(0, 3).map((a) => (
                      <li key={a.id}>
                        {formatDatePtBr(a.startsAt)} — {a.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
