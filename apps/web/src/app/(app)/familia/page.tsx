"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRightLeft,
  Copy,
  KeyRound,
  Link2,
  Plus,
  Shield,
  Star,
  Trash2,
  UserPlus,
  Users
} from "lucide-react";
import { type AssignableFamilyRole, type FamilyInvite } from "@saude-familiar/core";
import { useApp } from "@/lib/app-context";

export default function FamiliaPage() {
  const {
    user,
    isDemo,
    repository,
    families,
    activeFamily,
    defaultFamilyId,
    setDefaultFamily,
    profiles,
    selectFamily,
    refreshData,
    getIdToken
  } = useApp();

  const [newFamilyName, setNewFamilyName] = useState("");
  const [invites, setInvites] = useState<FamilyInvite[]>([]);
  const [inviteRole, setInviteRole] = useState<AssignableFamilyRole>("viewer");
  const [acceptFamilyId, setAcceptFamilyId] = useState("");
  const [acceptCode, setAcceptCode] = useState("");
  const [moveProfileId, setMoveProfileId] = useState("");
  const [moveTargetFamilyId, setMoveTargetFamilyId] = useState("");
  const [movingProfile, setMovingProfile] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadFamilyExtras = useCallback(async () => {
    if (!activeFamily) return;
    const invList = await repository.listInvites(activeFamily.id);
    setInvites(invList);
  }, [activeFamily, repository]);

  useEffect(() => {
    void loadFamilyExtras();
  }, [loadFamilyExtras]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const urlFamily = params.get("nucleo");
    const urlCode = params.get("convite");
    if (urlFamily) setAcceptFamilyId(urlFamily);
    if (urlCode) setAcceptCode(urlCode.toUpperCase());
  }, []);

  if (!user || !activeFamily) return null;

  const isAdmin = activeFamily.members[user.uid]?.role === "admin";
  const adminCount = Object.values(activeFamily.members).filter((m) => m.role === "admin").length;
  const adminTargetFamilies = families.filter(
    (f) => f.id !== activeFamily.id && f.members[user.uid]?.role === "admin"
  );

  async function handleCreateFamily(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !newFamilyName.trim()) return;
    setError(null);
    await repository.createFamily({
      name: newFamilyName.trim(),
      createdBy: user.uid,
      displayName: user.displayName,
      email: user.email
    });
    setNewFamilyName("");
    await refreshData();
    setFeedback("Novo núcleo familiar criado com sucesso.");
  }

  async function handleMoveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !activeFamily || !moveProfileId || !moveTargetFamilyId) return;
    setError(null);
    setFeedback(null);
    setMovingProfile(true);
    try {
      const result = await repository.moveProfileToFamily(
        activeFamily.id,
        moveTargetFamilyId,
        moveProfileId,
        user.uid,
        { uid: user.uid, displayName: user.displayName, email: user.email }
      );
      const targetName =
        families.find((f) => f.id === moveTargetFamilyId)?.name || "núcleo de destino";
      setMoveProfileId("");
      setMoveTargetFamilyId("");
      await refreshData();
      setFeedback(
        `Perfil "${result.profile.name}" movido com sucesso para "${targetName}" junto com seus registros clínicos.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível mover o perfil.");
    } finally {
      setMovingProfile(false);
    }
  }

  async function handleGenerateInvite() {
    if (!user || !activeFamily) return;
    setError(null);
    const inv = await repository.createInvite(
      activeFamily.id,
      activeFamily.name,
      inviteRole,
      user.uid
    );
    setFeedback(`Convite gerado: ${inv.code} (válido por 7 dias).`);
    await loadFamilyExtras();
  }

  async function handleRevokeInvite(code: string) {
    if (!activeFamily) return;
    setError(null);
    await repository.revokeInvite(activeFamily.id, code);
    setFeedback(`Convite ${code} revogado.`);
    await loadFamilyExtras();
  }

  async function handleRoleChange(targetUid: string, role: AssignableFamilyRole) {
    if (!activeFamily) return;
    setError(null);
    try {
      await repository.updateMemberRole(activeFamily.id, targetUid, role);
      await refreshData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao atualizar papel.");
    }
  }

  async function handleRemoveMember(targetUid: string) {
    if (!activeFamily) return;
    setError(null);
    try {
      await repository.removeMember(activeFamily.id, targetUid);
      await refreshData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao remover membro.");
    }
  }

  async function handleAcceptInvite(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    if (isDemo) {
      setFeedback(
        "No Modo Demonstração os convites são simulados localmente. Em produção, a rota /api/families/invite/accept valida o token Firebase."
      );
      return;
    }
    const token = await getIdToken();
    const res = await fetch("/api/families/invite/accept", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: JSON.stringify({ familyId: acceptFamilyId.trim(), code: acceptCode.trim() })
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Não foi possível aceitar o convite.");
      return;
    }
    setAcceptFamilyId("");
    setAcceptCode("");
    setFeedback(`Você entrou no núcleo "${data.familyName}" como ${data.role}.`);
    await refreshData();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Compartilhamento e Núcleo Familiar</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Gerencie núcleos independentes, permissões de responsáveis, convites e separação de perfis.
          </p>
        </div>
        <Link href="/privacidade#auditoria" className="btn-secondary text-xs">
          <Shield className="h-4 w-4 text-teal-600" />
          Ver Trilha de Auditoria
        </Link>
      </div>

      {feedback && (
        <div className="rounded-xl border border-teal-200 bg-teal-50 p-3 text-sm text-teal-800 dark:border-teal-900 dark:bg-teal-950/50 dark:text-teal-200">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* Núcleos do Usuário */}
      <section className="card-surface space-y-4 p-5">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-teal-600" />
          <h2 className="text-base font-semibold">Seus Núcleos Familiares</h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {families.map((fam) => {
            const isDefault = defaultFamilyId === fam.id;
            const isActive = fam.id === activeFamily.id;
            return (
              <div
                key={fam.id}
                className={`inline-flex items-center gap-1 rounded-xl border p-1 transition ${
                  isActive
                    ? "border-teal-600 bg-teal-600 text-white"
                    : "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setFeedback(null);
                    setError(null);
                    selectFamily(fam.id);
                  }}
                  className="px-3 py-1 text-sm font-medium"
                >
                  {fam.name}
                </button>
                {isDefault ? (
                  <span
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300"
                    }`}
                  >
                    <Star className="h-3 w-3 fill-current" />
                    Padrão
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={async () => {
                      await setDefaultFamily(fam.id);
                      setFeedback(`"${fam.name}" definido como núcleo padrão ao abrir o aplicativo.`);
                    }}
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                      isActive
                        ? "bg-white/15 text-white hover:bg-white/25"
                        : "text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-700"
                    }`}
                    title="Definir como núcleo padrão de visualização"
                  >
                    <Star className="h-3 w-3" />
                    Definir padrão
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <form onSubmit={handleCreateFamily} className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={newFamilyName}
            onChange={(e) => setNewFamilyName(e.target.value)}
            placeholder="Nome do novo núcleo (ex.: Guarda Sofia)"
            className="input-field min-w-0"
          />
          <button type="submit" className="btn-primary shrink-0">
            <Plus className="h-4 w-4" />
            Criar Núcleo
          </button>
        </form>
      </section>

      {/* Mover Perfil para Outro Núcleo (Isolamento em Guarda Compartilhada) */}
      {isAdmin && profiles.length > 0 && (
        <section className="card-surface space-y-3 p-5">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="h-5 w-5 text-teal-600" />
            <h2 className="text-base font-semibold">Mover Perfil para Outro Núcleo</h2>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Quer compartilhar apenas um perfil específico (ex.: filho ou familiar) sem expor sua ficha
            pessoal? Crie um novo núcleo acima e mova o perfil desejado junto com exames, medicações,
            vacinas e consultas.
          </p>
          {adminTargetFamilies.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
              Crie um segundo núcleo acima para poder separar ou mover perfis entre núcleos.
            </p>
          ) : (
            <form onSubmit={handleMoveProfile} className="grid gap-3 sm:grid-cols-3">
              <select
                aria-label="Selecionar perfil para mover"
                required
                value={moveProfileId}
                onChange={(e) => setMoveProfileId(e.target.value)}
                className="input-field"
              >
                <option value="">Escolha o perfil...</option>
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.relationship})
                  </option>
                ))}
              </select>
              <select
                aria-label="Selecionar núcleo de destino"
                required
                value={moveTargetFamilyId}
                onChange={(e) => setMoveTargetFamilyId(e.target.value)}
                className="input-field"
              >
                <option value="">Núcleo de destino...</option>
                {adminTargetFamilies.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={movingProfile || !moveProfileId || !moveTargetFamilyId}
                className="btn-secondary"
              >
                <ArrowRightLeft className="h-4 w-4" />
                {movingProfile ? "Movendo..." : "Mover Perfil"}
              </button>
            </form>
          )}
        </section>
      )}

      {/* Membros e Permissões */}
      <section className="card-surface space-y-4 p-5">
        <h2 className="text-base font-semibold">Membros de {activeFamily.name}</h2>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {Object.entries(activeFamily.members).map(([uid, member]) => {
            const isSoleAdmin = member.role === "admin" && adminCount <= 1;
            return (
              <div key={uid} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-medium">
                    {member.displayName}
                    {uid === user.uid ? " (Você)" : ""}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{member.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    aria-label={`Papel de ${member.displayName}`}
                    disabled={!isAdmin || isSoleAdmin}
                    title={
                      isSoleAdmin
                        ? "Promova outro administrador antes de alterar seu próprio papel"
                        : undefined
                    }
                    value={member.role === "caregiver" ? "editor" : member.role}
                    onChange={(e) => handleRoleChange(uid, e.target.value as AssignableFamilyRole)}
                    className="input-field w-auto py-1.5 text-xs"
                  >
                    <option value="admin">Administrador</option>
                    <option value="editor">Editor</option>
                    <option value="viewer">Leitor</option>
                  </select>
                  {isAdmin && uid !== user.uid && (
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(uid)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                      title="Remover membro"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remover
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Convites */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="card-surface space-y-4 p-5">
          <div className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-teal-600" />
            <h2 className="text-base font-semibold">Convidar Responsável</h2>
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <p>
              <strong>Atenção ao escopo:</strong> o convite concede acesso a{" "}
              <strong>todos os {profiles.length} perfil(is)</strong> cadastrados no núcleo{" "}
              <strong>{activeFamily.name}</strong>. Para compartilhar apenas um perfil específico,
              mova-o para um núcleo separado antes de convidar.
            </p>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300">
            Gere um código de uso único (válido por 7 dias) e envie por WhatsApp ou e-mail. Por
            segurança, o convite inicia em modo <strong>Leitor</strong>.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <select
              aria-label="Papel do convidado"
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as AssignableFamilyRole)}
              className="input-field"
              disabled={!isAdmin}
            >
              <option value="viewer">Leitor (apenas visualizar e exportar)</option>
              <option value="editor">Editor (cadastra, edita e exclui registros clínicos; não exclui o perfil)</option>
              <option value="admin">Administrador (controle total, membros e exclusão de perfis)</option>
            </select>
            <button
              type="button"
              onClick={handleGenerateInvite}
              disabled={!isAdmin}
              className="btn-primary shrink-0"
            >
              Gerar Código
            </button>
          </div>

          {invites.length > 0 && (
            <div className="space-y-2 pt-2">
              {invites.map((inv) => (
                <div
                  key={inv.code}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800"
                >
                  <div>
                    <p className="font-mono text-sm font-bold tracking-wider">{inv.code}</p>
                    <p className="text-slate-600 dark:text-slate-300">
                      Núcleo ID: <code>{inv.familyId}</code> • Papel:{" "}
                      <strong>
                        {inv.role === "viewer"
                          ? "Leitor"
                          : inv.role === "editor"
                            ? "Editor"
                            : "Administrador"}
                      </strong>
                      {inv.revoked ? " • Revogado" : inv.usedBy ? " • Utilizado" : " • Ativo"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {!inv.revoked && !inv.usedBy && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            const origin =
                              typeof window !== "undefined" ? window.location.origin : "";
                            const link = `${origin}/familia?nucleo=${encodeURIComponent(inv.familyId)}&convite=${encodeURIComponent(inv.code)}`;
                            void navigator.clipboard?.writeText(link);
                            setFeedback("Link direto de convite copiado para enviar por WhatsApp ou e-mail.");
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2 py-1 font-medium text-teal-800 hover:bg-teal-100 dark:bg-teal-950/60 dark:text-teal-300"
                          title="Copiar link direto de convite"
                        >
                          <Link2 className="h-3.5 w-3.5" />
                          Copiar Link
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard?.writeText(
                              `Convite Saúde Familiar — Núcleo: ${inv.familyId} | Código: ${inv.code}`
                            );
                            setFeedback("Código e ID do convite copiados.");
                          }}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                          title="Copiar código"
                          aria-label="Copiar código"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Código
                        </button>
                      </>
                    )}
                    {!inv.revoked && !inv.usedBy && isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleRevokeInvite(inv.code)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                        title="Revogar convite"
                        aria-label="Revogar convite"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Revogar
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card-surface space-y-4 p-5">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-teal-600" />
            <h2 className="text-base font-semibold">Entrar em um Núcleo por Convite</h2>
          </div>
          <form onSubmit={handleAcceptInvite} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium">ID do Núcleo Familiar</label>
              <input
                type="text"
                required
                value={acceptFamilyId}
                onChange={(e) => setAcceptFamilyId(e.target.value)}
                className="input-field"
                placeholder="ex.: fam_abc123"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Código do Convite</label>
              <input
                type="text"
                required
                value={acceptCode}
                onChange={(e) => setAcceptCode(e.target.value.toUpperCase())}
                className="input-field font-mono uppercase"
                placeholder="ex.: X9K2M7P4"
              />
            </div>
            <button type="submit" className="btn-primary w-full">
              Aceitar Convite
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
