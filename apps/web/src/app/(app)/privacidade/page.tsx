"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Download, Shield, Trash2 } from "lucide-react";
import {
  NON_DIAGNOSTIC_DISCLAIMER,
  formatDatePtBr,
  type AuditLog
} from "@saude-familiar/core";
import { useApp } from "@/lib/app-context";

export default function PrivacidadePage() {
  const { user, repository, activeFamily, activeProfile, refreshData } = useApp();
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [confirmName, setConfirmName] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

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
    setFeedback("Exportação JSON (portabilidade LGPD) concluída e registrada na auditoria.");
    await loadLogs();
  }

  async function handleCascadeDelete() {
    if (!user || !activeFamily || !activeProfile) return;
    if (confirmName.trim() !== activeProfile.name.trim()) return;
    setDeleting(true);
    try {
      await repository.deleteProfileCascade(activeFamily.id, activeProfile.id, user.uid);
      setConfirmName("");
      setFeedback("Perfil, registros clínicos e documentos privados removidos definitivamente.");
      await refreshData();
      await loadLogs();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Privacidade e LGPD</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Portabilidade completa de dados, trilha de auditoria e exclusão definitiva em cascata.
        </p>
      </div>

      <section className="card-surface flex items-start gap-3 border-l-4 border-l-teal-600 p-5">
        <Shield className="mt-0.5 h-5 w-5 shrink-0 text-teal-600" />
        <div className="space-y-1 text-sm">
          <h2 className="font-semibold">Proteção de Dados Sensíveis de Saúde</h2>
          <p className="text-slate-600 dark:text-slate-300">{NON_DIAGNOSTIC_DISCLAIMER}</p>
          <p className="text-xs text-slate-500">
            Todos os registros e arquivos privados permanecem isolados no seu núcleo familiar (
            <code>{activeFamily.id}</code>) com controle de acesso por papel.
          </p>
        </div>
      </section>

      {feedback && (
        <div className="rounded-xl border border-teal-200 bg-teal-50 p-3 text-sm text-teal-800 dark:border-teal-900 dark:bg-teal-950/50 dark:text-teal-200">
          {feedback}
        </div>
      )}

      {activeProfile && (
        <div className="grid gap-6 md:grid-cols-2">
          <section className="card-surface space-y-3 p-5">
            <h2 className="text-base font-semibold">Portabilidade de Dados (JSON)</h2>
            <p className="text-xs text-slate-500">
              Baixe um arquivo JSON estruturado contendo a ficha completa (incluindo histórico perinatal
              mesmo quando arquivado), exames, biomarcadores, medicações, vacinas, consultas, cirurgias e
              histórico familiar de <strong>{activeProfile.name}</strong>.
            </p>
            <button type="button" onClick={handleExportJson} className="btn-primary text-xs">
              <Download className="h-4 w-4" />
              Exportar Dados do Perfil (JSON)
            </button>
          </section>

          <section className="card-surface space-y-3 border-rose-200 p-5 dark:border-rose-900/60">
            <div className="flex items-center gap-2 text-rose-700 dark:text-rose-400">
              <AlertTriangle className="h-5 w-5" />
              <h2 className="text-base font-semibold">Exclusão Definitiva em Cascata</h2>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Esta ação remove permanentemente o perfil <strong>{activeProfile.name}</strong>, todos os
              registros clínicos associados e seus documentos privados. Para confirmar, digite o nome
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

      <section className="card-surface space-y-3 p-5">
        <h2 className="text-base font-semibold">Trilha de Auditoria ({auditLogs.length})</h2>
        {auditLogs.length === 0 ? (
          <p className="text-xs text-slate-500">Nenhum evento de auditoria registrado ainda.</p>
        ) : (
          <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 text-xs dark:divide-slate-800">
            {auditLogs.slice(0, 30).map((log) => (
              <div key={log.id} className="flex items-center justify-between py-2">
                <span>
                  <strong className="uppercase">{log.action}</strong> em <code>{log.entity}</code> (
                  <code>{log.entityId}</code>)
                </span>
                <span className="text-slate-400">{formatDatePtBr(log.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
