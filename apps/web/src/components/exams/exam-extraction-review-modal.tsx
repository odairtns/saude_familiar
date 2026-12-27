"use client";

import React, { useEffect, useState } from "react";
import { Plus, ShieldAlert, Sparkles, Trash2, Upload, X } from "lucide-react";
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
}

interface ExamExtractionReviewModalProps {
  open: boolean;
  initialFile?: File | null;
  editingExam?: Exam | null;
  editingResults?: ExamResult[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export function ExamExtractionReviewModal({
  open,
  initialFile,
  editingExam,
  editingResults,
  onClose,
  onSaved
}: ExamExtractionReviewModalProps) {
  const { user, isDemo, repository, activeFamily, activeProfile, getIdToken } = useApp();

  const [file, setFile] = useState<File | null>(initialFile ?? null);
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [extractWarning, setExtractWarning] = useState<string | null>(null);

  const [title, setTitle] = useState(editingExam?.title ?? "");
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
      refMax: r.refMax !== null && r.refMax !== undefined ? String(r.refMax) : ""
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

  async function handleRunAiExtraction() {
    if (!file) {
      setExtractWarning("Selecione primeiro um PDF ou imagem do exame.");
      return;
    }
    if (!privacyConsent) {
      setExtractWarning("Marque a caixa de ciência de privacidade antes de usar a extração via IA.");
      return;
    }
    if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
      setExtractWarning("O arquivo excede o limite de 10 MB.");
      return;
    }
    if (!(ALLOWED_DOCUMENT_MIME_TYPES as readonly string[]).includes(file.type)) {
      setExtractWarning("Formato inválido. Utilize PDF, JPG, PNG ou WebP.");
      return;
    }

    setExtractWarning(null);
    setExtracting(true);
    try {
      let data: ExamExtractionResponse;
      if (isDemo) {
        data = {
          examDate: new Date().toISOString().slice(0, 10),
          suggestedTitle: file.name.replace(/\.[^.]+$/, ""),
          suggestedCategory: "lab",
          suggestedExamTypeCode: "PAINEL_MULTIPLO",
          suggestedLabName: "Fleury",
          summary: "Prévia simulada no Modo Demonstração (não lê o conteúdo real do PDF sem chave Gemini).",
          warnings: [
            "Modo Demonstração ativo: os biomarcadores abaixo são fictícios apenas para ilustrar o fluxo. Para extrair dados reais do seu PDF via Gemini API, configure .env.local e acesse com sua conta."
          ],
          biomarkers: [
            {
              rawName: "TSH Ultra-sensível",
              biomarkerCode: "TSH",
              biomarkerStandardName: "TSH",
              valueNumeric: 2.15,
              valueText: "2,15",
              unit: "µUI/mL",
              refMin: 0.7,
              refMax: 4.5,
              isOutOfRange: false,
              confidence: "high"
            },
            {
              rawName: "Ferritina Sérica",
              biomarkerCode: "FERRITINA",
              biomarkerStandardName: "Ferritina",
              valueNumeric: 32,
              valueText: "32",
              unit: "ng/mL",
              refMin: 25,
              refMax: 140,
              isOutOfRange: false,
              confidence: "high"
            }
          ]
        };
      } else {
        const token = await getIdToken();
        const form = new FormData();
        form.append("file", file);
        form.append("privacyConsent", "true");
        const res = await fetch("/api/exams/extract", {
          method: "POST",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          body: form
        });
        const json = await res.json();
        if (!res.ok) {
          setExtractWarning(
            json.error ||
              "Não foi possível extrair automaticamente. Continue com o preenchimento manual."
          );
          return;
        }
        data = json as ExamExtractionResponse;
      }

      if (data.examDate) setExamDate(data.examDate);
      if (data.suggestedTitle) setTitle(data.suggestedTitle);
      setCategory(data.suggestedCategory);
      setExamTypeCode(data.suggestedExamTypeCode || "OUTRO");
      if (data.summary) setSummary(data.summary);
      if (data.warnings.length > 0) setExtractWarning(data.warnings.join(" "));
      setRows(
        data.biomarkers.map((b) => ({
          rawName: b.rawName,
          valueNumeric: b.valueNumeric !== null ? String(b.valueNumeric) : "",
          valueText: b.valueText || "",
          unit: b.unit || "",
          refMin: b.refMin !== null ? String(b.refMin) : "",
          refMax: b.refMax !== null ? String(b.refMax) : ""
        }))
      );
    } finally {
      setExtracting(false);
    }
  }

  function addEmptyBiomarker() {
    setRows((prev) => [
      ...prev,
      { rawName: "", valueNumeric: "", valueText: "", unit: "", refMin: "", refMax: "" }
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
          const valNum = r.valueNumeric.trim() !== "" ? Number(r.valueNumeric.replace(",", ".")) : null;
          const rMin = r.refMin.trim() !== "" ? Number(r.refMin.replace(",", ".")) : null;
          const rMax = r.refMax.trim() !== "" ? Number(r.refMax.replace(",", ".")) : null;
          return {
            profileId: activeProfile.id,
            labId,
            labName,
            biomarkerCode: normalized.biomarkerCode,
            biomarkerStandardName: normalized.biomarkerStandardName,
            rawName: r.rawName.trim(),
            valueNumeric: valNum !== null && !Number.isNaN(valNum) ? valNum : null,
            valueText: r.valueText.trim() || r.valueNumeric.trim(),
            unit: r.unit.trim() || normalized.defaultUnit || "",
            refMin: rMin !== null && !Number.isNaN(rMin) ? rMin : null,
            refMax: rMax !== null && !Number.isNaN(rMax) ? rMax : null,
            isOutOfRange: computeIsOutOfRange(valNum, rMin, rMax),
            measuredAt: examDate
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

      if (file) {
        await repository.uploadDocument(activeFamily.id, {
          profileId: activeProfile.id,
          relatedCollection: "exams",
          relatedId: exam.id,
          file,
          fileName: file.name,
          mimeType: file.type as HealthDocument["mimeType"],
          sizeBytes: file.size,
          uploadedBy: user.uid
        });
      }

      await onSaved();
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 pt-6 sm:pt-10">
      <div className="card-surface mb-8 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold">
              {editingExam ? "Editar Exame ou Laudo" : "Novo Exame ou Laudo (Revisão / Manual)"} —{" "}
              {activeProfile.name}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Você pode extrair biomarcadores de um PDF com conferência obrigatória ou preencher 100% manualmente.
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

        {/* Anexo + Extração Assistida */}
        <div className="space-y-3 rounded-xl border border-teal-200 bg-teal-50/50 p-4 dark:border-teal-900 dark:bg-teal-950/30">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <label className="btn-secondary cursor-pointer py-1.5 text-xs">
                <Upload className="h-3.5 w-3.5 text-teal-600" />
                <span>{file ? "Trocar arquivo" : "Escolher PDF ou Imagem"}</span>
                <input
                  type="file"
                  accept=".pdf,image/jpeg,image/png,image/webp"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  className="hidden"
                />
              </label>
              <span className="max-w-[240px] truncate text-xs text-slate-600 dark:text-slate-300">
                {file ? file.name : "Nenhum arquivo selecionado (opcional)"}
              </span>
            </div>
            <button
              type="button"
              onClick={handleRunAiExtraction}
              disabled={extracting || !file}
              className="btn-primary text-xs"
            >
              <Sparkles className="h-4 w-4" />
              {extracting ? "Extraindo..." : "Extrair Biomarcadores com IA"}
            </button>
          </div>

          <label className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={privacyConsent}
              onChange={(e) => setPrivacyConsent(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-600"
            />
            <span>
              <strong>Aviso de Privacidade:</strong> estou ciente de que a extração assistida envia o
              arquivo para processamento automatizado (camada gratuita Gemini API) apenas para
              sugerir valores nesta tela de conferência. Posso optar por não usar IA e preencher manualmente abaixo.
            </span>
          </label>

          {extractWarning && (
            <div className="flex items-center gap-2 rounded-lg bg-amber-100/80 p-2 text-xs text-amber-900 dark:bg-amber-950 dark:text-amber-200">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>{extractWarning}</span>
            </div>
          )}
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Título do Exame / Laudo *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="input-field"
                placeholder="Ex.: Controle Tireoidiano + Ferritina"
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
              <label className="mb-1 block text-xs font-medium">
                Tipo de Exame (opcional)
              </label>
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
              <h3 className="text-sm font-semibold">Biomarcadores para Gráficos de Evolução</h3>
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
              <p className="rounded-xl border border-dashed border-slate-300 p-3 text-center text-xs text-slate-500 dark:border-slate-700">
                Nenhum biomarcador listado ainda. Clique em "Adicionar Biomarcador" ou use a extração acima.
              </p>
            ) : (
              <div className="space-y-2">
                <div className="hidden grid-cols-12 gap-2 px-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500 sm:grid">
                  <span className="col-span-3">Biomarcador</span>
                  <span className="col-span-2">Valor</span>
                  <span className="col-span-2">Unidade</span>
                  <span className="col-span-2">Ref. Mín</span>
                  <span className="col-span-2">Ref. Máx</span>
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
                      placeholder="Unidade"
                      className="input-field py-1.5 text-xs sm:col-span-2"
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
                      placeholder="Ref. Mín"
                      className="input-field py-1.5 text-xs sm:col-span-2"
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
                      placeholder="Ref. Máx"
                      className="input-field py-1.5 text-xs sm:col-span-2"
                    />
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

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancelar
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? "Salvando..." : "Confirmar e Salvar Exame"}
            </button>
          </div>
        </form>
        </div>
      </div>
    </div>
  );
}
