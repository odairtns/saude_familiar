"use client";

import React, { useEffect, useState } from "react";
import { FileText, Plus, ShieldAlert, SkipForward, Sparkles, Trash2, Upload, X } from "lucide-react";
import {
  ALLOWED_DOCUMENT_MIME_TYPES,
  EXAM_TYPES,
  MAX_DOCUMENT_SIZE_BYTES,
  computeIsOutOfRange,
  normalizeBiomarkerName,
  type Exam,
  type ExamExtractionResponse,
  type ExamResult,
  type ExamResultInput,
  type HealthDocument
} from "@saude-familiar/core";
import { LabSelect, ProfessionalSelect } from "@/components/selectors/entity-selectors";
import { useApp } from "@/lib/app-context";

interface EditableBiomarkerRow {
  rawName: string;
  valueNumeric: string;
  valueText: string;
  unit: string;
  refMin: string;
  refMax: string;
  measuredAt: string;
}

interface BatchInfo {
  current: number;
  total: number;
  remainingNames: string[];
}

interface ExamExtractionReviewModalProps {
  open: boolean;
  initialFile?: File | null;
  batchInfo?: BatchInfo;
  onSkipBatchItem?: () => void;
  editingExam?: Exam | null;
  editingResults?: ExamResult[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export function ExamExtractionReviewModal({
  open,
  initialFile,
  batchInfo,
  onSkipBatchItem,
  editingExam,
  editingResults,
  onClose,
  onSaved
}: ExamExtractionReviewModalProps) {
  const { user, isDemo, repository, activeFamily, activeProfile, getIdToken } = useApp();

  const [files, setFiles] = useState<File[]>(() => (initialFile ? [initialFile] : []));
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [extractWarning, setExtractWarning] = useState<string | null>(null);
  const [documentKind, setDocumentKind] = useState<
    "laudo_evolutivo" | "laudo_completo" | "outro" | null
  >(null);

  const [title, setTitle] = useState(
    editingExam?.title ?? (initialFile ? initialFile.name.replace(/\.[^.]+$/, "") : "")
  );
  const [category, setCategory] = useState<"lab" | "imaging" | "clinical_report">(
    editingExam?.category ?? "lab"
  );
  const [examTypeCode, setExamTypeCode] = useState<string>(
    editingExam?.examTypeCode ?? "PAINEL_MULTIPLO"
  );
  const [examDate, setExamDate] = useState(
    editingExam?.examDate ?? new Date().toISOString().slice(0, 10)
  );
  const [professionalId, setProfessionalId] = useState<string | undefined>(
    editingExam?.professionalId
  );
  const [professionalName, setProfessionalName] = useState<string | undefined>(
    editingExam?.professionalName
  );
  const [labId, setLabId] = useState<string | undefined>(editingExam?.labId);
  const [labName, setLabName] = useState<string | undefined>(editingExam?.labName);
  const [summary, setSummary] = useState(editingExam?.summary ?? "");
  const [notes, setNotes] = useState(editingExam?.notes ?? "");
  const [rows, setRows] = useState<EditableBiomarkerRow[]>(() =>
    (editingResults ?? []).map((r) => ({
      rawName: r.rawName,
      valueNumeric:
        r.valueNumeric !== null && r.valueNumeric !== undefined ? String(r.valueNumeric) : "",
      valueText: r.valueText ?? "",
      unit: r.unit ?? "",
      refMin: r.refMin !== null && r.refMin !== undefined ? String(r.refMin) : "",
      refMax: r.refMax !== null && r.refMax !== undefined ? String(r.refMax) : "",
      measuredAt: r.measuredAt ?? ""
    }))
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || typeof document === "undefined") return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (!open || !user || !activeFamily || !activeProfile) return null;

  const primaryFile = files[0] ?? null;

  function handleSelectFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (picked.length === 0) return;
    setFiles((prev) => {
      const existingNames = new Set(prev.map((f) => `${f.name}-${f.size}`));
      const uniqueNew = picked.filter((f) => !existingNames.has(`${f.name}-${f.size}`));
      return [...prev, ...uniqueNew];
    });
    if (!title.trim() && picked[0]) {
      setTitle(picked[0].name.replace(/\.[^.]+$/, ""));
    }
  }

  async function tryMatchLabByName(suggestedLabName?: string | null) {
    if (!suggestedLabName || !activeFamily) return;
    const labs = await repository.listLabs(activeFamily.id);
    const needle = suggestedLabName.toLowerCase();
    const matched = labs.find(
      (l) =>
        needle.includes(l.name.toLowerCase()) || l.name.toLowerCase().includes(needle)
    );
    if (matched) {
      setLabId(matched.id);
      setLabName(matched.name);
    } else {
      setLabName(suggestedLabName);
    }
  }

  async function handleRunAiExtraction() {
    if (!primaryFile) {
      setExtractWarning("Selecione primeiro um PDF ou imagem do exame.");
      return;
    }
    if (!privacyConsent) {
      setExtractWarning("Marque a caixa de ciência de privacidade antes de usar a extração via IA.");
      return;
    }
    if (primaryFile.size > MAX_DOCUMENT_SIZE_BYTES) {
      setExtractWarning("O arquivo excede o limite de 10 MB.");
      return;
    }
    if (!(ALLOWED_DOCUMENT_MIME_TYPES as readonly string[]).includes(primaryFile.type)) {
      setExtractWarning("Formato inválido. Utilize PDF, JPG, PNG ou WebP.");
      return;
    }

    setExtractWarning(null);
    setExtracting(true);
    try {
      let data: ExamExtractionResponse;
      if (isDemo) {
        data = {
          documentKind: "laudo_completo",
          examDate: new Date().toISOString().slice(0, 10),
          suggestedTitle: primaryFile.name.replace(/\.[^.]+$/, ""),
          suggestedCategory: "lab",
          suggestedExamTypeCode: "PAINEL_MULTIPLO",
          suggestedLabName: "Fleury",
          summary:
            "Prévia simulada no Modo Demonstração (não lê o conteúdo real do PDF sem chave Gemini).",
          warnings: [
            "Modo Demonstração ativo: os biomarcadores abaixo são fictícios apenas para ilustrar o fluxo. Para extrair dados reais do seu PDF via Gemini API, acesse com sua conta real."
          ],
          biomarkers: [
            {
              rawName: "TSH Ultra-sensível",
              biomarkerCode: "TSH",
              biomarkerStandardName: "TSH",
              valueNumeric: 5.4,
              valueText: "5,40",
              unit: "µUI/mL",
              refMin: 0.67,
              refMax: 4.16,
              isOutOfRange: true,
              measuredAt: new Date().toISOString().slice(0, 10),
              confidence: "high"
            },
            {
              rawName: "Tiroxina Livre (T4 Livre)",
              biomarkerCode: "T4_LIVRE",
              biomarkerStandardName: "T4 Livre",
              valueNumeric: 1.13,
              valueText: "1,13",
              unit: "ng/dL",
              refMin: 1.04,
              refMax: 1.64,
              isOutOfRange: false,
              measuredAt: new Date().toISOString().slice(0, 10),
              confidence: "high"
            }
          ]
        };
      } else {
        const token = await getIdToken();
        const form = new FormData();
        form.append("file", primaryFile);
        form.append("privacyConsent", "true");

        const res = await fetch("/api/exams/extract", {
          method: "POST",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          body: form
        });
        const json = await res.json();
        if (!res.ok) {
          setExtractWarning(
            json.error || "Não foi possível extrair automaticamente. Continue manualmente abaixo."
          );
          return;
        }
        data = json as ExamExtractionResponse;
      }

      setDocumentKind(data.documentKind ?? null);
      if (data.examDate) setExamDate(data.examDate);
      if (data.suggestedTitle) setTitle(data.suggestedTitle);
      setCategory(data.suggestedCategory);
      if (data.suggestedExamTypeCode && EXAM_TYPES.some((t) => t.code === data.suggestedExamTypeCode)) {
        setExamTypeCode(data.suggestedExamTypeCode);
      }
      if (data.summary) setSummary(data.summary);
      if (data.suggestedLabName) {
        await tryMatchLabByName(data.suggestedLabName);
      }
      if (data.suggestedProfessionalName && !professionalName) {
        setProfessionalName(data.suggestedProfessionalName);
      }
      if (data.warnings?.length) setExtractWarning(data.warnings.join(" "));
      if (data.biomarkers.length > 0) {
        setRows(
          data.biomarkers.map((b) => ({
            rawName: b.rawName,
            valueNumeric:
              b.valueNumeric !== null && b.valueNumeric !== undefined
                ? String(b.valueNumeric)
                : b.valueText || "",
            valueText: b.valueText ?? "",
            unit: b.unit,
            refMin: b.refMin !== null && b.refMin !== undefined ? String(b.refMin) : "",
            refMax: b.refMax !== null && b.refMax !== undefined ? String(b.refMax) : "",
            measuredAt: b.measuredAt ?? data.examDate ?? ""
          }))
        );
      }
    } catch {
      setExtractWarning("Falha de comunicação com o extrator. Continue manualmente abaixo.");
    } finally {
      setExtracting(false);
    }
  }

  function addEmptyBiomarker() {
    setRows((prev) => [
      ...prev,
      {
        rawName: "",
        valueNumeric: "",
        valueText: "",
        unit: "",
        refMin: "",
        refMax: "",
        measuredAt: examDate
      }
    ]);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !activeFamily || !activeProfile) return;
    setSaving(true);
    try {
      const selectedType = EXAM_TYPES.find((t) => t.code === examTypeCode);
      const results: ExamResultInput[] = rows
        .filter((r) => r.rawName.trim())
        .map((r) => {
          const normalized = normalizeBiomarkerName(r.rawName);
          const rawVal = r.valueNumeric.trim();
          const parsedVal = rawVal !== "" ? Number(rawVal.replace(",", ".")) : NaN;
          const valNum = !Number.isNaN(parsedVal) && rawVal !== "" ? parsedVal : null;
          const rMin = r.refMin.trim() !== "" ? Number(r.refMin.replace(",", ".")) : null;
          const rMax = r.refMax.trim() !== "" ? Number(r.refMax.replace(",", ".")) : null;
          const rowDate = /^\d{4}-\d{2}-\d{2}$/.test(r.measuredAt.trim())
            ? r.measuredAt.trim()
            : examDate;
          return {
            profileId: activeProfile.id,
            labId,
            labName,
            biomarkerCode: normalized.biomarkerCode,
            biomarkerStandardName: normalized.biomarkerStandardName,
            rawName: r.rawName.trim(),
            valueNumeric: valNum,
            valueText: r.valueText.trim() || rawVal,
            unit: r.unit.trim() || normalized.defaultUnit || "",
            refMin: rMin !== null && !Number.isNaN(rMin) ? rMin : null,
            refMax: rMax !== null && !Number.isNaN(rMax) ? rMax : null,
            isOutOfRange: computeIsOutOfRange(valNum, rMin, rMax),
            measuredAt: rowDate
          };
        });

      const { exam } = await repository.saveExamWithResults(
        activeFamily.id,
        {
          id: editingExam?.id,
          profileId: activeProfile.id,
          professionalId,
          professionalName,
          labId,
          labName,
          category,
          examTypeCode,
          examTypeLabel: selectedType?.label || "Outro",
          title: title.trim() || selectedType?.label || "Exame",
          examDate,
          summary: summary.trim(),
          notes: notes.trim()
        },
        results,
        user.uid
      );

      for (const f of files) {
        if (
          f.size <= MAX_DOCUMENT_SIZE_BYTES &&
          (ALLOWED_DOCUMENT_MIME_TYPES as readonly string[]).includes(f.type)
        ) {
          await repository.uploadDocument(activeFamily.id, {
            profileId: activeProfile.id,
            relatedCollection: "exams",
            relatedId: exam.id,
            file: f,
            fileName: f.name,
            mimeType: f.type as HealthDocument["mimeType"],
            sizeBytes: f.size,
            uploadedBy: user.uid
          });
        }
      }

      await onSaved();
      if (!batchInfo || batchInfo.current >= batchInfo.total) {
        onClose();
      }
    } finally {
      setSaving(false);
    }
  }

  const showDateColumn =
    documentKind === "laudo_evolutivo" ||
    rows.some((r) => r.measuredAt && r.measuredAt !== examDate);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 pt-6 sm:pt-10">
      <div className="card-surface mb-8 flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold">
              {editingExam ? "Editar Exame ou Laudo" : "Novo Exame ou Laudo (Revisão / Manual)"} —{" "}
              {activeProfile.name}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Você pode anexar um ou mais arquivos, extrair biomarcadores via IA (inclusive Laudos
              Evolutivos com várias datas) ou preencher 100% manualmente.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {/* Barra de Progresso do Upload em Lote */}
          {batchInfo && batchInfo.total > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-300 bg-teal-50 px-4 py-2.5 text-xs text-teal-900 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200">
              <div>
                <p className="font-semibold">
                  Upload em Lote — Arquivo {batchInfo.current} de {batchInfo.total}
                </p>
                <p className="text-[11px] opacity-90">
                  Ao salvar este exame, o próximo arquivo da fila abrirá automaticamente.
                </p>
              </div>
              {onSkipBatchItem && (
                <button
                  type="button"
                  onClick={onSkipBatchItem}
                  className="btn-secondary py-1 text-xs"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                  Pular este arquivo
                </button>
              )}
            </div>
          )}

          {/* Anexos (Múltiplos) + Extração Assistida */}
          <div className="space-y-3 rounded-xl border border-teal-200 bg-teal-50/50 p-4 dark:border-teal-900 dark:bg-teal-950/30">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <label className="btn-secondary cursor-pointer py-1.5 text-xs">
                  <Upload className="h-3.5 w-3.5 text-teal-600" />
                  <span>
                    {files.length > 0 ? "Adicionar mais arquivos" : "Escolher PDF(s) ou Imagem(ns)"}
                  </span>
                  <input
                    type="file"
                    multiple
                    accept=".pdf,image/jpeg,image/png,image/webp"
                    onChange={handleSelectFiles}
                    className="hidden"
                  />
                </label>
                {files.length === 0 && (
                  <span className="text-xs text-slate-600 dark:text-slate-300">
                    Nenhum arquivo selecionado (opcional)
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleRunAiExtraction}
                disabled={extracting || !primaryFile}
                className="btn-primary text-xs"
              >
                <Sparkles className="h-4 w-4" />
                {extracting ? "Lendo documento com IA..." : "Extrair Biomarcadores com IA"}
              </button>
            </div>

            {files.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {files.map((f, idx) => (
                  <span
                    key={`${f.name}-${f.size}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-white px-2.5 py-1 text-xs text-slate-700 dark:border-teal-800 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <FileText className="h-3.5 w-3.5 text-teal-600" />
                    <span className="max-w-[200px] truncate">{f.name}</span>
                    {idx === 0 && files.length > 1 && (
                      <span className="rounded bg-teal-100 px-1.5 py-0.5 text-[10px] font-semibold text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                        IA
                      </span>
                    )}
                    <button
                      type="button"
                      aria-label={`Remover ${f.name}`}
                      onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <label className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={privacyConsent}
                onChange={(e) => setPrivacyConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-600"
              />
              <span>
                <strong>Aviso de Privacidade:</strong> estou ciente de que a extração assistida
                envia o arquivo para processamento automatizado (camada gratuita Gemini API) apenas
                para sugerir valores nesta tela de conferência. Posso optar por não usar IA e
                preencher manualmente abaixo.
              </span>
            </label>

            {extractWarning && (
              <div className="flex items-center gap-2 rounded-lg bg-amber-100/80 p-2 text-xs text-amber-900 dark:bg-amber-95 dark:bg-amber-950/60 dark:text-amber-200">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>{extractWarning}</span>
              </div>
            )}
          </div>

          <form id="exam-review-form" onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium">Título do Exame / Laudo *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="input-field"
                  placeholder="Ex.: Controle Tireoidiano + Hemograma"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Data da Coleta / Laudo *</label>
                <input
                  type="date"
                  required
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Tipo de Exame (opcional)</label>
                <select
                  value={examTypeCode}
                  onChange={(e) => {
                    setExamTypeCode(e.target.value);
                    const found = EXAM_TYPES.find((t) => t.code === e.target.value);
                    if (found) setCategory(found.defaultCategory);
                  }}
                  className="input-field"
                >
                  {EXAM_TYPES.map((t) => (
                    <option key={t.code} value={t.code}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Categoria</label>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as "lab" | "imaging" | "clinical_report")
                  }
                  className="input-field"
                >
                  <option value="lab">Exame Laboratorial</option>
                  <option value="imaging">Exame de Imagem</option>
                  <option value="clinical_report">Laudo Médico / Relatório</option>
                </select>
              </div>
              <LabSelect
                valueId={labId}
                onChange={(lab) => {
                  setLabId(lab.id);
                  setLabName(lab.name);
                }}
              />
              <ProfessionalSelect
                valueId={professionalId}
                label="Médico Solicitante / Responsável"
                onChange={(prof) => {
                  setProfessionalId(prof.id);
                  setProfessionalName(prof.name);
                }}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">Resumo Objetivo</label>
              <input
                type="text"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="input-field"
                placeholder="Anotação pessoal rápida sobre o resultado"
              />
            </div>

            {/* Tabela de Biomarcadores (Conferência / Manual) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">
                  Biomarcadores para Gráficos de Evolução ({rows.length})
                </h3>
                <button
                  type="button"
                  onClick={addEmptyBiomarker}
                  className="btn-secondary py-1 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Adicionar Biomarcador
                </button>
              </div>

              {rows.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-300 p-3 text-center text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300">
                  Nenhum biomarcador listado ainda. Clique em "Adicionar Biomarcador" ou use a
                  extração acima.
                </p>
              ) : (
                <div className="space-y-2">
                  <div className="hidden grid-cols-12 gap-2 px-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500 sm:grid">
                    <span className={showDateColumn ? "col-span-3" : "col-span-3"}>Biomarcador</span>
                    <span className={showDateColumn ? "col-span-2" : "col-span-2"}>Valor</span>
                    <span className={showDateColumn ? "col-span-1" : "col-span-2"}>Unid.</span>
                    <span className={showDateColumn ? "col-span-1" : "col-span-2"}>Mín</span>
                    <span className={showDateColumn ? "col-span-1" : "col-span-2"}>Máx</span>
                    {showDateColumn && <span className="col-span-3">Data Coleta</span>}
                    <span className="col-span-1 text-center">Ação</span>
                  </div>
                  {rows.map((row, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 p-2 sm:grid-cols-12 dark:border-slate-800"
                    >
                      <input
                        type="text"
                        aria-label="Biomarcador"
                        value={row.rawName}
                        onChange={(e) =>
                          setRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, rawName: e.target.value } : r))
                          )
                        }
                        placeholder="Ex.: TSH Ultra-sensível"
                        className="input-field col-span-2 py-1.5 text-xs sm:col-span-3"
                      />
                      <input
                        type="text"
                        aria-label="Valor"
                        value={row.valueNumeric}
                        onChange={(e) =>
                          setRows((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, valueNumeric: e.target.value } : r
                            )
                          )
                        }
                        placeholder="Valor"
                        className="input-field py-1.5 text-xs sm:col-span-2"
                      />
                      <input
                        type="text"
                        aria-label="Unidade"
                        value={row.unit}
                        onChange={(e) =>
                          setRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, unit: e.target.value } : r))
                          )
                        }
                        placeholder="Unid."
                        className={`input-field py-1.5 text-xs ${showDateColumn ? "sm:col-span-1" : "sm:col-span-2"}`}
                      />
                      <input
                        type="text"
                        aria-label="Referência mínima"
                        value={row.refMin}
                        onChange={(e) =>
                          setRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, refMin: e.target.value } : r))
                          )
                        }
                        placeholder="Mín"
                        className={`input-field py-1.5 text-xs ${showDateColumn ? "sm:col-span-1" : "sm:col-span-2"}`}
                      />
                      <input
                        type="text"
                        aria-label="Referência máxima"
                        value={row.refMax}
                        onChange={(e) =>
                          setRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, refMax: e.target.value } : r))
                          )
                        }
                        placeholder="Máx"
                        className={`input-field py-1.5 text-xs ${showDateColumn ? "sm:col-span-1" : "sm:col-span-2"}`}
                      />
                      {showDateColumn && (
                        <input
                          type="date"
                          aria-label="Data da coleta"
                          value={row.measuredAt || examDate}
                          onChange={(e) =>
                            setRows((prev) =>
                              prev.map((r, i) =>
                                i === idx ? { ...r, measuredAt: e.target.value } : r
                              )
                            )
                          }
                          className="input-field col-span-2 py-1.5 text-xs sm:col-span-3"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => setRows((prev) => prev.filter((_, i) => i !== idx))}
                        className="col-span-2 flex items-center justify-center rounded-lg py-1 text-rose-600 hover:bg-rose-50 sm:col-span-1"
                        title="Remover linha"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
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
          </form>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-slate-50/80 px-6 py-3.5 dark:border-slate-800 dark:bg-slate-900/90">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancelar
          </button>
          <button
            type="submit"
            form="exam-review-form"
            disabled={saving}
            className="btn-primary"
          >
            {saving
              ? "Salvando..."
              : batchInfo && batchInfo.current < batchInfo.total
                ? `Salvar e Próximo (${batchInfo.current}/${batchInfo.total})`
                : editingExam
                  ? "Salvar Alterações"
                  : "Salvar Exame"}
          </button>
        </div>
      </div>
    </div>
  );
}
