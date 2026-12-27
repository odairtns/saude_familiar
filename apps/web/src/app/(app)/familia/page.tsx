"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Copy, KeyRound, Plus, Trash2, UserPlus, Users } from "lucide-react";
import { type AssignableFamilyRole, type FamilyInvite } from "@saude-familiar/core";
import { useApp } from "@/lib/app-context";

export default function FamiliaPage() {
  const {
    user,
    isDemo,
    repository,
    families,
    activeFamily,
    selectFamily,
    refreshData,
    getIdToken
  } = useApp();

  const [newFamilyName, setNewFamilyName] = useState("");
  const [invites, setInvites] = useState<FamilyInvite[]>([]);
  const [inviteRole, setInviteRole] = useState<AssignableFamilyRole>("editor");
  const [acceptFamilyId, setAcceptFamilyId] = useState("");
  const [acceptCode, setAcceptCode] = useState("");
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

  if (!user || !activeFamily) return null;

  const isAdmin = activeFamily.members[user.uid]?.role === "admin";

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
      setFeedback("No Modo Demonstração os convites são simulados localmente. Em produção, a rota /api/families/invite/accept valida o token Firebase.");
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
          <h1 className="text-2xl font-bold">Núcleo Familiar</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Gerencie núcleos independentes, permissões de responsáveis e convites.
          </p>
        </div>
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
          {families.map((fam) => (
            <button
              key={fam.id}
              type="button"
              onClick={() => selectFamily(fam.id)}
              className={`rounded-xl border px-4 py-2 text-sm font-medium transition ${
                fam.id === activeFamily.id
                  ? "border-teal-600 bg-teal-600 text-white"
                  : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              }`}
            >
              {fam.name}
            </button>
          ))}
        </div>

        <form onSubmit={handleCreateFamily} className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={newFamilyName}
            onChange={(e) => setNewFamilyName(e.target.value)}
            placeholder="Nome de um novo núcleo (ex.: Núcleo da Irmã)"
            className="input-field"
          />
          <button type="submit" className="btn-primary shrink-0">
            <Plus className="h-4 w-4" />
            Criar Núcleo
          </button>
        </form>
      </section>

      {/* Membros e Permissões */}
      <section className="card-surface space-y-4 p-5">
        <h2 className="text-base font-semibold">Membros de {activeFamily.name}</h2>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {Object.entries(activeFamily.members).map(([uid, member]) => (
            <div key={uid} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-medium">{member.displayName}</p>
                <p className="text-xs text-slate-500">{member.email}</p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  aria-label={`Papel de ${member.displayName}`}
                  disabled={!isAdmin}
                  value={member.role === "caregiver" ? "editor" : member.role}
                  onChange={(e) => handleRoleChange(uid, e.target.value as AssignableFamilyRole)}
                  className="input-field w-auto py-1.5 text-xs"
                >
                  <option value="admin">Administrador (admin)</option>
                  <option value="editor">Editor (editor)</option>
                  <option value="viewer">Leitor (viewer)</option>
                </select>
                {isAdmin && uid !== user.uid && (
                  <button
                    type="button"
                    onClick={() => handleRemoveMember(uid)}
                    className="rounded-lg p-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                    title="Remover membro"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Convites */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="card-surface space-y-4 p-5">
          <div className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-teal-600" />
            <h2 className="text-base font-semibold">Convidar Responsável</h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Gere um código de uso único (válido por 7 dias) e envie por WhatsApp ou e-mail.
          </p>
          <div className="flex gap-2">
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as AssignableFamilyRole)}
              className="input-field"
              disabled={!isAdmin}
            >
              <option value="editor">Editor (pode cadastrar e editar)</option>
              <option value="viewer">Leitor (apenas visualizar e exportar)</option>
              <option value="admin">Administrador (controle total)</option>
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
                  className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800"
                >
                  <div>
                    <p className="font-mono text-sm font-bold tracking-wider">{inv.code}</p>
                    <p className="text-slate-500">
                      Núcleo ID: <code>{inv.familyId}</code> • Papel: <strong>{inv.role}</strong>
                      {inv.revoked ? " • Revogado" : inv.usedBy ? " • Utilizado" : " • Ativo"}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    {!inv.revoked && !inv.usedBy && (
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(
                            `Convite Saúde Familiar — Núcleo: ${inv.familyId} | Código: ${inv.code}`
                          );
                          setFeedback("Dados do convite copiados.");
                        }}
                        className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                        title="Copiar convite"
                        aria-label="Copiar convite"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                    )}
                    {!inv.revoked && !inv.usedBy && isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleRevokeInvite(inv.code)}
                        className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                        title="Revogar convite"
                        aria-label="Revogar convite"
                      >
                        <Trash2 className="h-4 w-4" />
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
