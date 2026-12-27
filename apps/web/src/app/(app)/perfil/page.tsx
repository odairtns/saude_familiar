"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Archive, ArrowRight, Baby, ChevronDown, ChevronUp, Plus, Save, User, Users } from "lucide-react";
import {
  BIRTH_TYPES,
  BLOOD_TYPES,
  RELATIONSHIPS,
  SEX_OPTIONS,
  formatAgeLabel,
  groupFamilyHistoryByKinship,
  shouldSuggestPerinatalArchive,
  type BloodType,
  type FamilyHistoryItem,
  type HealthProfile,
  type PerinatalHistory
} from "@saude-familiar/core";
import { useApp } from "@/lib/app-context";

function emptyPerinatal(): PerinatalHistory {
  return {
    gestation: { gestationWeeks: undefined, complications: "", prenatalNotes: "" },
    birth: {
      birthType: undefined,
      birthWeightGrams: undefined,
      birthLengthCm: undefined,
      headCircumferenceCm: undefined,
      apgar1: undefined,
      apgar5: undefined,
      neededNicu: false,
      nicuNotes: "",
      neonatalScreenings: { pezinho: "", orelhinha: "", coracaozinho: "", olhinho: "" }
    }
  };
}

export default function PerfilPage() {
  const { user, repository, activeFamily, profiles, activeProfile, selectProfile, refreshData } =
    useApp();

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [selectedPreset, setSelectedPreset] = useState<"self" | "adult_dependent" | "child">("self");
  const [profileType, setProfileType] = useState<"child" | "adult">("adult");
  const [name, setName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [relationship, setRelationship] = useState<string>("Titular (Eu)");
  const [customRelationship, setCustomRelationship] = useState("");
  const [sex, setSex] = useState<string>("");
  const [bloodType, setBloodType] = useState<BloodType>("Não informado");
  const [allergiesText, setAllergiesText] = useState("");
  const [conditionsText, setConditionsText] = useState("");
  const [emergencyName, setEmergencyName] = useState("");
  const [emergencyPhone, setEmergencyPhone] = useState("");
  const [emergencyRel, setEmergencyRel] = useState("");
  const [notes, setNotes] = useState("");
  const [perinatal, setPerinatal] = useState<PerinatalHistory>(emptyPerinatal());
  const [showPerinatalInSummary, setShowPerinatalInSummary] = useState(false);
  const [expandPerinatalForm, setExpandPerinatalForm] = useState(false);
  const [familyHistory, setFamilyHistory] = useState<FamilyHistoryItem[]>([]);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function loadIntoForm(profile: HealthProfile) {
    setEditingId(profile.id);
    setProfileType(profile.profileType);
    setName(profile.name);
    setBirthDate(profile.birthDate);
    if ((RELATIONSHIPS as readonly string[]).includes(profile.relationship)) {
      setRelationship(profile.relationship);
      setCustomRelationship("");
    } else {
      setRelationship("Outro");
      setCustomRelationship(profile.relationship);
    }
    setSex(profile.sex);
    setBloodType(profile.bloodType);
    setAllergiesText(profile.allergies.join(", "));
    setConditionsText(profile.chronicConditions.join(", "));
    setEmergencyName(profile.emergencyContact?.name || "");
    setEmergencyPhone(profile.emergencyContact?.phone || "");
    setEmergencyRel(profile.emergencyContact?.relationship || "");
    setNotes(profile.notes || "");
    setPerinatal(profile.perinatalHistory || emptyPerinatal());
    setShowPerinatalInSummary(profile.showPerinatalInSummary);
    setExpandPerinatalForm(false);
  }

  function applyQuickPreset(preset: "self" | "adult_dependent" | "child") {
    setSelectedPreset(preset);
    const ownerName = user?.displayName?.trim() || "";
    if (preset === "self") {
      setProfileType("adult");
      setRelationship("Titular (Eu)");
      if (!name.trim() && ownerName && !user?.isDemo) {
        setName(ownerName);
      }
      setShowPerinatalInSummary(false);
      setExpandPerinatalForm(false);
    } else if (preset === "adult_dependent") {
      setProfileType("adult");
      setRelationship("Pai");
      if (ownerName && name.trim() === ownerName) {
        setName("");
      }
      setSex("");
      setShowPerinatalInSummary(false);
      setExpandPerinatalForm(false);
    } else {
      setProfileType("child");
      setRelationship("Filho(a)");
      if (ownerName && name.trim() === ownerName) {
        setName("");
      }
      setSex("");
      setShowPerinatalInSummary(true);
      setExpandPerinatalForm(false);
    }
  }

  function startNewProfile() {
    const isFirst = profiles.length === 0;
    const urlPreset =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("preset")
        : null;
    const initialPreset: "self" | "adult_dependent" | "child" =
      urlPreset === "dependent" ? "adult_dependent" : isFirst ? "self" : "adult_dependent";

    setEditingId(undefined);
    setSelectedPreset(initialPreset);
    setProfileType("adult");
    setName(
      initialPreset === "self" && user?.displayName && !user.isDemo ? user.displayName : ""
    );
    setBirthDate("");
    setRelationship(initialPreset === "self" ? "Titular (Eu)" : "Pai");
    setCustomRelationship("");
    setSex("");
    setBloodType("Não informado");
    setAllergiesText("");
    setConditionsText("");
    setEmergencyName("");
    setEmergencyPhone("");
    setEmergencyRel("");
    setNotes("");
    setPerinatal(emptyPerinatal());
    setShowPerinatalInSummary(false);
    setExpandPerinatalForm(false);
    setSavedMsg(null);
  }

  useEffect(() => {
    if (activeProfile) {
      loadIntoForm(activeProfile);
    } else {
      startNewProfile();
    }
  }, [activeProfile]);

  useEffect(() => {
    if (!activeFamily || !activeProfile) return;
    void repository.listFamilyHistory(activeFamily.id, activeProfile.id).then(setFamilyHistory);
  }, [activeFamily, activeProfile, repository]);

  if (!user || !activeFamily) return null;

  const hasPerinatalData = Boolean(
    perinatal.gestation?.gestationWeeks ||
      perinatal.gestation?.complications ||
      perinatal.gestation?.prenatalNotes ||
      perinatal.birth?.birthType ||
      perinatal.birth?.birthWeightGrams ||
      perinatal.birth?.apgar1 !== undefined
  );

  const suggestArchive =
    birthDate &&
    shouldSuggestPerinatalArchive({
      birthDate,
      showPerinatalInSummary,
      perinatalHistory: hasPerinatalData ? perinatal : null
    });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !activeFamily) return;
    setErrorMsg(null);
    setSavedMsg(null);
    setSaving(true);
    try {
      const finalRelationship =
        relationship === "Outro" && customRelationship.trim()
          ? customRelationship.trim()
          : relationship;

      const saved = await repository.saveProfile(
        activeFamily.id,
        {
          id: editingId,
          profileType,
          name: name.trim(),
          birthDate,
          relationship: finalRelationship,
          sex,
          bloodType,
          allergies: allergiesText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          chronicConditions: conditionsText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          emergencyContact: {
            name: emergencyName.trim() || undefined,
            phone: emergencyPhone.trim() || undefined,
            relationship: emergencyRel.trim() || undefined
          },
          perinatalHistory: profileType === "child" || hasPerinatalData ? perinatal : null,
          showPerinatalInSummary,
          notes: notes.trim()
        },
        user.uid
      );
      await refreshData();
      selectProfile(saved.id);
      setSavedMsg("Ficha do perfil salva com sucesso.");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Não foi possível salvar a ficha do perfil."
      );
    } finally {
      setSaving(false);
    }
  }

  const groupedHistory = groupFamilyHistoryByKinship(familyHistory);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">
            {editingId ? `Ficha de ${name || "Perfil"}` : "Novo Perfil de Saúde"}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {profileType === "child"
              ? "Dados base, alergias, condições crônicas e dados opcionais de gestação/nascimento."
              : "Dados base, tipo sanguíneo, alergias, condições crônicas e contato de emergência."}
          </p>
        </div>
        <button type="button" onClick={startNewProfile} className="btn-primary">
          <Plus className="h-4 w-4" />
          Novo Perfil
        </button>
      </div>

      {!editingId && (
        <section className="card-surface space-y-3 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
            Quem você está cadastrando?
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => applyQuickPreset("self")}
              aria-pressed={selectedPreset === "self"}
              className={`flex items-center gap-2 rounded-xl border p-3 text-left text-xs font-medium transition ${
                selectedPreset === "self"
                  ? "border-teal-600 bg-teal-50 text-teal-900 ring-1 ring-teal-600 dark:bg-teal-950/60 dark:text-teal-200"
                  : "border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
              }`}
            >
              <User className="h-4 w-4 shrink-0 text-teal-600" />
              <div>
                <p className="font-semibold">Meu perfil (Adulto)</p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">Uso pessoal ou titular</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => applyQuickPreset("adult_dependent")}
              aria-pressed={selectedPreset === "adult_dependent"}
              className={`flex items-center gap-2 rounded-xl border p-3 text-left text-xs font-medium transition ${
                selectedPreset === "adult_dependent"
                  ? "border-teal-600 bg-teal-50 text-teal-900 ring-1 ring-teal-600 dark:bg-teal-950/60 dark:text-teal-200"
                  : "border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
              }`}
            >
              <Users className="h-4 w-4 shrink-0 text-teal-600" />
              <div>
                <p className="font-semibold">Familiar Adulto / Idoso</p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">Pais, cônjuge ou parentes</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => applyQuickPreset("child")}
              aria-pressed={selectedPreset === "child"}
              className={`flex items-center gap-2 rounded-xl border p-3 text-left text-xs font-medium transition ${
                selectedPreset === "child"
                  ? "border-teal-600 bg-teal-50 text-teal-900 ring-1 ring-teal-600 dark:bg-teal-950/60 dark:text-teal-200"
                  : "border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
              }`}
            >
              <Baby className="h-4 w-4 shrink-0 text-teal-600" />
              <div>
                <p className="font-semibold">Criança / Adolescente</p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">Com dados de nascimento opcionais</p>
              </div>
            </button>
          </div>
        </section>
      )}

      {profiles.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {profiles.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => selectProfile(p.id)}
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                editingId === p.id
                  ? "border-teal-600 bg-teal-600 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              }`}
            >
              {p.profileType === "child" ? <Baby className="h-3.5 w-3.5" /> : <User className="h-3.5 w-3.5" />}
              {p.name} ({formatAgeLabel(p.birthDate)})
            </button>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="card-surface space-y-4 p-5">
          <h2 className="text-base font-semibold">Identificação e Dados Clínicos Base</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Boolean(editingId) && (
              <div>
                <label className="mb-1 block text-xs font-medium">Tipo de Perfil</label>
                <select
                  value={profileType}
                  onChange={(e) => {
                    const next = e.target.value as "child" | "adult";
                    setProfileType(next);
                  }}
                  className="input-field"
                >
                  <option value="child">Criança / Pediátrico</option>
                  <option value="adult">Adulto</option>
                </select>
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-medium">Nome completo *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-field"
                placeholder={relationship === "Titular (Eu)" ? "Seu nome completo" : "Nome completo"}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Data de nascimento *</label>
              <input
                type="date"
                required
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Parentesco *</label>
              <select
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
                className="input-field"
              >
                {RELATIONSHIPS.map((rel) => (
                  <option key={rel} value={rel}>
                    {rel}
                  </option>
                ))}
              </select>
              {relationship === "Outro" && (
                <input
                  type="text"
                  value={customRelationship}
                  onChange={(e) => setCustomRelationship(e.target.value)}
                  placeholder="Especifique o parentesco"
                  className="input-field mt-2"
                />
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Sexo *</label>
              <select
                required
                value={sex}
                onChange={(e) => setSex(e.target.value)}
                className="input-field"
              >
                <option value="">Selecione...</option>
                {SEX_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Tipo Sanguíneo</label>
              <select
                value={bloodType}
                onChange={(e) => setBloodType(e.target.value as BloodType)}
                className="input-field"
              >
                {BLOOD_TYPES.map((bt) => (
                  <option key={bt} value={bt}>
                    {bt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">
                Alergias (separadas por vírgula)
              </label>
              <input
                type="text"
                value={allergiesText}
                onChange={(e) => setAllergiesText(e.target.value)}
                className="input-field"
                placeholder="Ex.: Dipirona, Proteína do leite"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">
                Condições Crônicas / Principais (separadas por vírgula)
              </label>
              <input
                type="text"
                value={conditionsText}
                onChange={(e) => setConditionsText(e.target.value)}
                className="input-field"
                placeholder="Ex.: Hipotireoidismo, Rinite alérgica"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Contato de Emergência (Nome)</label>
              <input
                type="text"
                value={emergencyName}
                onChange={(e) => setEmergencyName(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Telefone de Emergência</label>
              <input
                type="text"
                value={emergencyPhone}
                onChange={(e) => setEmergencyPhone(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Vínculo</label>
              <input
                type="text"
                value={emergencyRel}
                onChange={(e) => setEmergencyRel(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Observações Gerais</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="input-field"
            />
          </div>
        </section>

        {/* Dados Gestacionais e Perinatais (FR-005 & FR-005a) */}
        {(profileType === "child" || hasPerinatalData) && (
          <section className="card-surface space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {showPerinatalInSummary ? (
                  <Baby className="h-5 w-5 text-teal-600" />
                ) : (
                  <Archive className="h-5 w-5 text-slate-400" />
                )}
                <div>
                  <h2 className="text-base font-semibold">
                    {showPerinatalInSummary
                      ? "Dados Gestacionais e Perinatais"
                      : "Histórico Perinatal (Arquivado)"}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Os dados nunca são apagados; você escolhe se eles continuam em destaque e no Dossiê PDF.
                  </p>
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={showPerinatalInSummary}
                  onChange={(e) => setShowPerinatalInSummary(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                Incluir dados gestacionais/perinatais no resumo e no Dossiê PDF
              </label>
            </div>

            {suggestArchive && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                <span>
                  Este perfil já completou 12 anos ou mais. Deseja arquivar os dados gestacionais/perinatais do Dossiê PDF mantendo-os preservados no histórico?
                </span>
                <button
                  type="button"
                  onClick={() => setShowPerinatalInSummary(false)}
                  className="btn-secondary py-1 text-xs"
                >
                  Arquivar agora
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setExpandPerinatalForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50/70 px-3 py-1.5 text-xs font-medium text-teal-800 hover:bg-teal-100 dark:border-teal-900 dark:bg-teal-950/40 dark:text-teal-300"
            >
              {expandPerinatalForm ? (
                <>
                  <ChevronUp className="h-4 w-4" /> Recolher dados gestacionais e de nascimento (opcional)
                </>
              ) : (
                <>
                  <ChevronDown className="h-4 w-4" /> Preencher ou ver dados de gestação e nascimento (opcional)
                </>
              )}
            </button>

            {expandPerinatalForm && (
              <div className="space-y-5 pt-2">
                <div className="space-y-3 rounded-xl border border-slate-200/80 p-4 dark:border-slate-800">
                  <h3 className="text-sm font-semibold text-teal-700 dark:text-teal-400">
                    1. Gestação / Pré-Natal
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium">Semanas de gestação</label>
                      <input
                        type="number"
                        min={20}
                        max={45}
                        value={perinatal.gestation?.gestationWeeks ?? ""}
                        onChange={(e) =>
                          setPerinatal((prev) => ({
                            ...prev,
                            gestation: {
                              ...prev.gestation,
                              gestationWeeks: e.target.value ? Number(e.target.value) : undefined
                            }
                          }))
                        }
                        className="input-field"
                        placeholder="Ex.: 38"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-medium">Intercorrências gestacionais</label>
                      <input
                        type="text"
                        value={perinatal.gestation?.complications ?? ""}
                        onChange={(e) =>
                          setPerinatal((prev) => ({
                            ...prev,
                            gestation: { ...prev.gestation, complications: e.target.value }
                          }))
                        }
                        className="input-field"
                        placeholder="Ex.: Diabetes gestacional, pré-eclâmpsia..."
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Observações do pré-natal</label>
                    <textarea
                      rows={2}
                      value={perinatal.gestation?.prenatalNotes ?? ""}
                      onChange={(e) =>
                        setPerinatal((prev) => ({
                          ...prev,
                          gestation: { ...prev.gestation, prenatalNotes: e.target.value }
                        }))
                      }
                      className="input-field"
                    />
                  </div>
                </div>

                <div className="space-y-3 rounded-xl border border-slate-200/80 p-4 dark:border-slate-800">
                  <h3 className="text-sm font-semibold text-teal-700 dark:text-teal-400">
                    2. Parto e Nascimento
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-medium">Tipo de parto</label>
                      <select
                        value={perinatal.birth?.birthType ?? ""}
                        onChange={(e) =>
                          setPerinatal((prev) => ({
                            ...prev,
                            birth: {
                              ...prev.birth,
                              birthType: (e.target.value || undefined) as
                                | "normal"
                                | "cesarea"
                                | "forceps"
                                | "outro"
                                | undefined
                            }
                          }))
                        }
                        className="input-field"
                      >
                        <option value="">Não informado</option>
                        {BIRTH_TYPES.map((bt) => (
                          <option key={bt.value} value={bt.value}>
                            {bt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium">Peso (g)</label>
                      <input
                        type="number"
                        value={perinatal.birth?.birthWeightGrams ?? ""}
                        onChange={(e) =>
                          setPerinatal((prev) => ({
                            ...prev,
                            birth: {
                              ...prev.birth,
                              birthWeightGrams: e.target.value ? Number(e.target.value) : undefined
                            }
                          }))
                        }
                        className="input-field"
                        placeholder="3120"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium">Comp. (cm)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={perinatal.birth?.birthLengthCm ?? ""}
                        onChange={(e) =>
                          setPerinatal((prev) => ({
                            ...prev,
                            birth: {
                              ...prev.birth,
                              birthLengthCm: e.target.value ? Number(e.target.value) : undefined
                            }
                          }))
                        }
                        className="input-field"
                        placeholder="48.5"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium">APGAR 1º</label>
                      <input
                        type="number"
                        min={0}
                        max={10}
                        value={perinatal.birth?.apgar1 ?? ""}
                        onChange={(e) =>
                          setPerinatal((prev) => ({
                            ...prev,
                            birth: {
                              ...prev.birth,
                              apgar1: e.target.value ? Number(e.target.value) : undefined
                            }
                          }))
                        }
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium">APGAR 5º</label>
                      <input
                        type="number"
                        min={0}
                        max={10}
                        value={perinatal.birth?.apgar5 ?? ""}
                        onChange={(e) =>
                          setPerinatal((prev) => ({
                            ...prev,
                            birth: {
                              ...prev.birth,
                              apgar5: e.target.value ? Number(e.target.value) : undefined
                            }
                          }))
                        }
                        className="input-field"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <label className="mb-1 block text-xs font-medium">Perímetro Cefálico (cm)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={perinatal.birth?.headCircumferenceCm ?? ""}
                        onChange={(e) =>
                          setPerinatal((prev) => ({
                            ...prev,
                            birth: {
                              ...prev.birth,
                              headCircumferenceCm: e.target.value
                                ? Number(e.target.value)
                                : undefined
                            }
                          }))
                        }
                        className="input-field"
                      />
                    </div>
                    <div className="flex items-end pb-2">
                      <label className="inline-flex items-center gap-2 text-xs font-medium">
                        <input
                          type="checkbox"
                          checked={Boolean(perinatal.birth?.neededNicu)}
                          onChange={(e) =>
                            setPerinatal((prev) => ({
                              ...prev,
                              birth: { ...prev.birth, neededNicu: e.target.checked }
                            }))
                          }
                          className="h-4 w-4 rounded border-slate-300 text-teal-600"
                        />
                        Necessitou UTI Neonatal
                      </label>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-medium">Detalhes UTI / Alta</label>
                      <input
                        type="text"
                        value={perinatal.birth?.nicuNotes ?? ""}
                        onChange={(e) =>
                          setPerinatal((prev) => ({
                            ...prev,
                            birth: { ...prev.birth, nicuNotes: e.target.value }
                          }))
                        }
                        className="input-field"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {(
                      [
                        ["pezinho", "Teste do pezinho"],
                        ["orelhinha", "Teste da orelhinha"],
                        ["coracaozinho", "Teste do coraçãozinho"],
                        ["olhinho", "Teste do olhinho"]
                      ] as const
                    ).map(([test, label]) => (
                      <div key={test}>
                        <label className="mb-1 block text-xs font-medium">{label}</label>
                        <input
                          type="text"
                          value={perinatal.birth?.neonatalScreenings?.[test] ?? ""}
                          onChange={(e) =>
                            setPerinatal((prev) => ({
                              ...prev,
                              birth: {
                                ...prev.birth,
                                neonatalScreenings: {
                                  ...prev.birth?.neonatalScreenings,
                                  [test]: e.target.value
                                }
                              }
                            }))
                          }
                          className="input-field"
                          placeholder="Normal / resultado"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {errorMsg && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
            <strong>Erro ao salvar:</strong> {errorMsg}
          </div>
        )}

        {savedMsg && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50 p-3.5 text-sm text-teal-800 dark:border-teal-900 dark:bg-teal-950/50 dark:text-teal-200">
            <span className="font-medium">{savedMsg}</span>
            <div className="flex flex-wrap gap-2">
              <Link href="/" className="btn-primary py-1.5 text-xs">
                Ir para Consulta Rápida
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={startNewProfile}
                className="btn-secondary py-1.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Adicionar outro perfil
              </button>
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary disabled:opacity-60">
            <Save className="h-4 w-4" />
            {saving ? "Salvando..." : "Salvar Ficha do Perfil"}
          </button>
        </div>
      </form>

      {/* Resumo de Histórico Familiar integrado na Ficha Completa (FR-018a — oculto em Novo Perfil) */}
      {Boolean(editingId) && Object.keys(groupedHistory).length > 0 && (
        <section className="card-surface space-y-3 p-5">
          <h2 className="text-base font-semibold">Resumo de Histórico Familiar (Antecedentes)</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {Object.entries(groupedHistory).map(([kinship, items]) => (
              <div
                key={kinship}
                className="rounded-xl border border-slate-200 p-3 dark:border-slate-800"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-teal-700 dark:text-teal-400">
                  {kinship}
                </p>
                <ul className="mt-1 space-y-1 text-sm">
                  {items.map((item) => (
                    <li key={item.id}>
                      <strong>{item.conditionLabel}</strong>
                      {item.notes ? ` — ${item.notes}` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
