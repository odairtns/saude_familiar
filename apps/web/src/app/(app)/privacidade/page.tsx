"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Download, Shield, Trash2, UserX } from "lucide-react";
import {
  NON_DIAGNOSTIC_DISCLAIMER,
  formatAuditLogEntry,
  type AuditLog
} from "@saude-familiar/core";
import { useApp } from "@/lib/app-context";

export default function PrivacidadePage() {
  const router = useRouter();
  const { user, repository, activeFamily, profiles, activeProfile, refreshData, deleteAccount } =
    useApp();
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [confirmName, setConfirmName] = useState("");
  const [confirmAccountWord, setConfirmAccountWord] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [exportingFamily, setExportingFamily] = useState(false);

  const loadLogs = useCallback(async () => {
    if (!activeFamily) return;
    const logs = await repository.listAuditLogs(activeFamily.id);
    setAuditLogs(logs);
  }, [activeFamily, repository]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  if (!user || !activeFamily) return null;

  const isAdmin = activeFamily.members[user.uid]?.role === "admin";

  async function handleExportJson() {
    if (!user || !activeFamily || !activeProfile) return;
    setError(null);
    const bundle = await repository.exportProfileBundle(
      activeFamily.id,
      activeProfile.id,
      user.uid
    );
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `saude-familiar-${activeProfile.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback("Cópia de segurança do perfil (JSON) concluída e registrada na auditoria.");
    await loadLogs();
  }

  async function handleExportFullFamilyJson() {
    if (!user || !activeFamily || profiles.length === 0) return;
    setError(null);
    setExportingFamily(true);
    try {
      const bundles = await Promise.all(
        profiles.map((p) => repository.exportProfileBundle(activeFamily.id, p.id, user.uid))
      );
      const fullBackup = {
        schemaVersion: "1.0.0",
        exportedAt: new Date().toISOString(),
        disclaimer: NON_DIAGNOSTIC_DISCLAIMER,
        family: { id: activeFamily.id, name: activeFamily.name },
        profilesCount: bundles.length,
        profiles: bundles
      };
      const blob = new Blob([JSON.stringify(fullBackup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `saude-familiar-backup-completo-${activeFamily.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setFeedback(
        `Backup completo do núcleo "${activeFamily.name}" (${bundles.length} perfil(is)) baixado com sucesso.`
      );
      await loadLogs();
    } finally {
      setExportingFamily(false);
    }
  }

  async function handleCascadeDelete() {
    if (!user || !activeFamily || !activeProfile) return;
    if (confirmName.trim() !== activeProfile.name.trim()) return;
    setError(null);
    setDeleting(true);
    try {
      await repository.deleteProfileCascade(activeFamily.id, activeProfile.id, user.uid);
      setConfirmName("");
      setFeedback("Perfil, registros clínicos e documentos privados removidos definitivamente.");
      await refreshData();
      await loadLogs();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao excluir perfil.");
    } finally {
      setDeleting(false);
    }
  }

  async function handleDeleteAccount() {
    if (confirmAccountWord.trim().toUpperCase() !== "EXCLUIR") return;
    setError(null);
    setDeletingAccount(true);
    try {
      await deleteAccount("EXCLUIR");
      router.replace("/login");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível excluir sua conta.");
    } finally {
      setDeletingAccount(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Privacidade e LGPD</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Backup completo dos dados, histórico de alterações (auditoria) e exclusão definitiva.
        </p>
      </div>

      <section className="card-surface flex items-start gap-3 border-l-4 border-l-teal-600 p-5">
        <Shield className="mt-0.5 h-5 w-5 shrink-0 text-teal-600" />
        <div className="space-y-1.5 text-sm">
          <h2 className="font-semibold">Proteção de Dados Sensíveis de Saúde</h2>
          <p className="text-slate-700 dark:text-slate-300">{NON_DIAGNOSTIC_DISCLAIMER}</p>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Todos os registros e anexos privados permanecem isolados no núcleo{" "}
            <strong>{activeFamily.name}</strong> com controle de acesso por papel. Consulte nossos{" "}
            <Link href="/termos" className="font-medium text-teal-700 hover:underline dark:text-teal-400">
              Termos de Uso
            </Link>{" "}
            e a{" "}
            <Link
              href="/privacidade-politica"
              className="font-medium text-teal-700 hover:underline dark:text-teal-400"
            >
              Política de Privacidade (LGPD)
            </Link>
            .
          </p>
        </div>
      </section>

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

      {activeProfile && (
        <div className="grid gap-6 md:grid-cols-2">
          <section className="card-surface space-y-3 p-5">
            <h2 className="text-base font-semibold">Cópia de Segurança e Portabilidade (JSON)</h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Baixe uma cópia completa contendo ficha, exames, medicações, vacinas, consultas,
              cirurgias e histórico familiar de <strong>{activeProfile.name}</strong> — ou o backup
              consolidado de todos os perfis deste núcleo.
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={handleExportJson} className="btn-primary text-xs">
                <Download className="h-4 w-4" />
                Baixar Cópia de {activeProfile.name}
              </button>
              {profiles.length > 1 && (
                <button
                  type="button"
                  disabled={exportingFamily}
                  onClick={handleExportFullFamilyJson}
                  className="btn-secondary text-xs"
                >
                  <Download className="h-4 w-4 text-teal-600" />
                  {exportingFamily
                    ? "Gerando backup..."
                    : `Backup Completo do Núcleo (${profiles.length} perfis)`}
                </button>
              )}
            </div>
          </section>

          <section className="card-surface space-y-3 border-rose-200 p-5 dark:border-rose-900/60">
            <div className="flex items-center gap-2 text-rose-700 dark:text-rose-400">
              <AlertTriangle className="h-5 w-5" />
              <h2 className="text-base font-semibold">Apagar Perfil Permanentemente</h2>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Esta ação remove definitivamente o perfil <strong>{activeProfile.name}</strong>, todos
              os registros clínicos associados e seus arquivos privados. Para confirmar, digite o nome
              exato do perfil abaixo:
            </p>
            <input
              type="text"
              value={confirmName}
              onChange={(e) => setConfirmName(e.target.value)}
              placeholder={activeProfile.name}
              disabled={!isAdmin}
              className="input-field"
            />
            <button
              type="button"
              disabled={!isAdmin || deleting || confirmName.trim() !== activeProfile.name.trim()}
              onClick={handleCascadeDelete}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
              {deleting ? "Excluindo..." : "Excluir Perfil Definitivamente"}
            </button>
          </section>
        </div>
      )}

      {/* Trilha de Auditoria em Linguagem Humana */}
      <section id="auditoria" className="card-surface scroll-mt-24 space-y-3 p-5">
        <div>
          <h2 className="text-base font-semibold">
            Registro de Atividades — Trilha de Auditoria ({auditLogs.length})
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Registro imutável mostrando quem realizou cada ação, o que foi feito e a data/hora exata.
          </p>
        </div>
        {auditLogs.length === 0 ? (
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Nenhum evento de auditoria registrado ainda.
          </p>
        ) : (
          <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto text-xs dark:divide-slate-800">
            {auditLogs.slice(0, 40).map((log) => {
              const entry = formatAuditLogEntry(log, activeFamily.members);
              return (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                >
                  <p className="text-slate-800 dark:text-slate-200">
                    <strong className="font-semibold text-teal-800 dark:text-teal-300">
                      {entry.actorLabel}
                    </strong>{" "}
                    — {entry.description}
                  </p>
                  <span className="shrink-0 font-medium text-slate-600 dark:text-slate-400">
                    {entry.dateTimeLabel}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Exclusão Completa da Conta do Usuário */}
      <section className="card-surface space-y-3 border-rose-200 p-5 dark:border-rose-900/60">
        <div className="flex items-center gap-2 text-rose-700 dark:text-rose-400">
          <UserX className="h-5 w-5" />
          <h2 className="text-base font-semibold">Exclusão Completa da Conta</h2>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300">
          Encerra definitivamente seu acesso ao Saúde Familiar, remove sua conta de autenticação e
          apaga os núcleos familiares onde você é o único membro. Para confirmar, digite{" "}
          <strong>EXCLUIR</strong> abaixo:
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={confirmAccountWord}
            onChange={(e) => setConfirmAccountWord(e.target.value)}
            placeholder="Digite EXCLUIR para confirmar"
            className="input-field sm:max-w-xs"
          />
          <button
            type="button"
            disabled={deletingAccount || confirmAccountWord.trim().toUpperCase() !== "EXCLUIR"}
            onClick={handleDeleteAccount}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <UserX className="h-4 w-4" />
            {deletingAccount ? "Encerrando conta..." : "Excluir Minha Conta Definitivamente"}
          </button>
        </div>
      </section>
    </div>
  );
}
