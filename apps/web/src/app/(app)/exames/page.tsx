"use client";

import React, { useCallback, useEffect, useState } from "react";
import { FileText, Pencil, Plus, Trash2, TrendingUp, Upload } from "lucide-react";
import {
  EXAM_TYPES,
  MAX_BATCH_UPLOAD_FILES,
  formatDatePtBr,
  type Exam,
  type ExamResult,
  type HealthDocument,
  type Lab
} from "@saude-familiar/core";
import { DocumentUploader } from "@/components/documents/document-uploader";
import { BiomarkerChart } from "@/components/exams/biomarker-chart";
import { ExamExtractionReviewModal } from "@/components/exams/exam-extraction-review-modal";
import { useApp } from "@/lib/app-context";

export default function ExamesPage() {
  const { user, repository, activeFamily, activeProfile } = useApp();

  const [tab, setTab] = useState<"files" | "charts">("files");
  const [exams, setExams] = useState<Exam[]>([]);
  const [results, setResults] = useState<ExamResult[]>([]);
  const [documents, setDocuments] = useState<HealthDocument[]>([]);
  const [labs, setLabs] = useState<Lab[]>([]);

  const [filterType, setFilterType] = useState("ALL");
  const [filterLab, setFilterLab] = useState("ALL");
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<Exam | null>(null);
  const [batchQueue, setBatchQueue] = useState<File[]>([]);
  const [batchTotal, setBatchTotal] = useState(0);
  const [batchWarning, setBatchWarning] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    if (!activeFamily || !activeProfile) return;
    const [exList, resList, docList, labList] = await Promise.all([
      repository.listExams(activeFamily.id, activeProfile.id),
      repository.listExamResults(activeFamily.id, activeProfile.id),
      repository.listDocuments(activeFamily.id, activeProfile.id),
      repository.listLabs(activeFamily.id)
    ]);
    setExams(exList);
    setResults(resList);
    setDocuments(docList);
    setLabs(labList);
  }, [activeFamily, activeProfile, repository]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("novo") === "1") {
      setEditingExam(null);
      setModalOpen(true);
    }
  }, []);

  if (!user || !activeFamily || !activeProfile) {
    return (
      <div className="card-surface p-6 text-sm text-slate-500">
        Selecione ou crie um perfil para acompanhar exames e laudos.
      </div>
    );
  }

  function handleBatchFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (selected.length === 0) return;
    if (selected.length > MAX_BATCH_UPLOAD_FILES) {
      setBatchWarning(
        `Limite de ${MAX_BATCH_UPLOAD_FILES} arquivos por lote. Os primeiros ${MAX_BATCH_UPLOAD_FILES} foram adicionados à fila sequencial.`
      );
      const sliced = selected.slice(0, MAX_BATCH_UPLOAD_FILES);
      setBatchQueue(sliced);
      setBatchTotal(sliced.length);
    } else {
      setBatchWarning(null);
      setBatchQueue(selected);
      setBatchTotal(selected.length);
    }
    setEditingExam(null);
    setModalOpen(true);
  }

  const filteredExams = exams.filter((ex) => {
    if (filterType !== "ALL" && ex.examTypeCode !== filterType) return false;
    if (filterLab !== "ALL" && ex.labId !== filterLab) return false;
    if (search.trim() && !ex.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const currentBatchFile = batchQueue[0] ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold">Exames e Laudos</h1>
            <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800 dark:bg-teal-950 dark:text-teal-300">
              Para: {activeProfile.name}
            </span>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Exames laboratoriais, imagem e laudos unificados com extração assistida e gráficos de evolução.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="btn-secondary cursor-pointer text-xs">
            <Upload className="h-4 w-4" />
            Upload em Lote (até {MAX_BATCH_UPLOAD_FILES})
            <input
              type="file"
              multiple
              accept=".pdf,image/jpeg,image/png,image/webp"
              onChange={handleBatchFiles}
              className="hidden"
            />
          </label>
          <button
            type="button"
            onClick={() => {
              setBatchQueue([]);
              setEditingExam(null);
              setModalOpen(true);
            }}
            className="btn-primary text-xs"
          >
            <Plus className="h-4 w-4" />
            Novo Exame / Laudo
          </button>
        </div>
      </div>

      {batchWarning && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
          {batchWarning}
        </div>
      )}

      {batchQueue.length > 0 && (
        <div className="flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs text-teal-800 dark:border-teal-900 dark:bg-teal-950/50 dark:text-teal-200">
          <span>
            Fila de Upload em Lote: <strong>{batchQueue.length}</strong> arquivo(s) restante(s) — próximo:{" "}
            <code>{batchQueue[0].name}</code>
          </span>
          <div className="flex gap-2">
            <button type="button" onClick={() => setModalOpen(true)} className="btn-primary py-1 text-xs">
              Revisar Próximo
            </button>
            <button
              type="button"
              onClick={() => setBatchQueue((prev) => prev.slice(1))}
              className="btn-secondary py-1 text-xs"
            >
              Pular Arquivo
            </button>
          </div>
        </div>
      )}

      {/* Abas: Arquivos vs Gráficos */}
      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setTab("files")}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2 text-sm font-medium transition ${
            tab === "files"
              ? "border-teal-600 text-teal-700 dark:text-teal-400"
              : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          <FileText className="h-4 w-4" />
          Arquivos e Laudos ({exams.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("charts")}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2 text-sm font-medium transition ${
            tab === "charts"
              ? "border-teal-600 text-teal-700 dark:text-teal-400"
              : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          <TrendingUp className="h-4 w-4" />
          Indicadores e Gráficos ({results.length})
        </button>
      </div>

      {tab === "charts" ? (
        <BiomarkerChart exams={exams} results={results} />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-3">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por título..."
              className="input-field"
            />
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="input-field"
            >
              <option value="ALL">Todos os tipos de exame</option>
              {EXAM_TYPES.map((t) => (
                <option key={t.code} value={t.code}>
                  {t.label}
                </option>
              ))}
            </select>
            <select
              value={filterLab}
              onChange={(e) => setFilterLab(e.target.value)}
              className="input-field"
            >
              <option value="ALL">Todos os laboratórios</option>
              {labs.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>

          {filteredExams.length === 0 ? (
            <div className="card-surface p-8 text-center text-sm text-slate-600 dark:text-slate-300">
              {exams.length === 0
                ? "Nenhum exame ou laudo cadastrado ainda para este perfil."
                : "Nenhum exame ou laudo encontrado para o filtro selecionado."}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredExams.map((exam) => {
                const examMarkers = results.filter((r) => r.examId === exam.id);
                return (
                  <article key={exam.id} className="card-surface space-y-2 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          {exam.examTypeCode !== "PAINEL_MULTIPLO" && exam.examTypeLabel && (
                            <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-700 dark:bg-teal-950 dark:text-teal-300">
                              {exam.examTypeLabel.replace(/\s*\(Opcional\)\s*/gi, "").trim()}
                            </span>
                          )}
                          <span className="text-xs text-slate-600 dark:text-slate-300">
                            {formatDatePtBr(exam.examDate)}
                          </span>
                          {exam.labName && (
                            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                              • {exam.labName}
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1 text-base font-semibold">{exam.title}</h3>
                        {exam.professionalName && (
                          <p className="text-xs text-slate-600 dark:text-slate-300">
                            Solicitante/Responsável: {exam.professionalName}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setBatchQueue([]);
                            setEditingExam(exam);
                            setModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-700 dark:text-slate-200 dark:hover:bg-slate-800"
                          title="Editar exame e biomarcadores"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await repository.deleteExam(activeFamily.id, exam.id, user.uid);
                            await loadAll();
                          }}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                          title="Excluir exame"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Excluir
                        </button>
                      </div>
                    </div>

                    {exam.summary && (
                      <p className="text-sm text-slate-600 dark:text-slate-300">{exam.summary}</p>
                    )}

                    {examMarkers.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {examMarkers.map((m) => (
                          <span
                            key={m.id}
                            className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                              m.isOutOfRange
                                ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200"
                                : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            }`}
                          >
                            {m.biomarkerStandardName}: {m.valueNumeric ?? m.valueText} {m.unit}
                          </span>
                        ))}
                      </div>
                    )}

                    <DocumentUploader
                      relatedCollection="exams"
                      relatedId={exam.id}
                      documents={documents}
                      onChanged={loadAll}
                    />
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      <ExamExtractionReviewModal
        key={
          editingExam?.id ??
          (currentBatchFile
            ? `batch-${batchTotal - batchQueue.length + 1}-${currentBatchFile.name}`
            : modalOpen
              ? "manual-open"
              : "closed")
        }
        open={modalOpen}
        initialFile={currentBatchFile}
        batchInfo={
          batchQueue.length > 0
            ? {
                current: Math.max(1, batchTotal - batchQueue.length + 1),
                total: Math.max(batchTotal, batchQueue.length),
                remainingNames: batchQueue.map((f) => f.name)
              }
            : undefined
        }
        onSkipBatchItem={() => {
          if (batchQueue.length > 1) {
            setBatchQueue((prev) => prev.slice(1));
          } else {
            setBatchQueue([]);
            setBatchTotal(0);
            setModalOpen(false);
          }
        }}
        editingExam={editingExam}
        editingResults={editingExam ? results.filter((r) => r.examId === editingExam.id) : undefined}
        onClose={() => {
          setModalOpen(false);
          setEditingExam(null);
        }}
        onSaved={async () => {
          await loadAll();
          setEditingExam(null);
          if (batchQueue.length > 1) {
            setBatchQueue((prev) => prev.slice(1));
            setModalOpen(true);
          } else {
            setBatchQueue([]);
            setBatchTotal(0);
            setModalOpen(false);
          }
        }}
      />
    </div>
  );
}
