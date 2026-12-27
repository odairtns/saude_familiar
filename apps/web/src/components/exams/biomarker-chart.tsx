"use client";

import React, { useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import {
  EXAM_TYPES,
  computeNiceYDomain,
  formatDatePtBr,
  type Exam,
  type ExamResult
} from "@saude-familiar/core";

interface BiomarkerChartProps {
  exams: Exam[];
  results: ExamResult[];
}

export function BiomarkerChart({ exams, results }: BiomarkerChartProps) {
  const examById = useMemo(() => {
    const map = new Map<string, Exam>();
    for (const ex of exams) map.set(ex.id, ex);
    return map;
  }, [exams]);

  const biomarkers = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of results) {
      map.set(r.biomarkerCode, r.biomarkerStandardName);
    }
    return Array.from(map.entries());
  }, [results]);

  const labs = useMemo(() => {
    const set = new Set<string>();
    for (const r of results) {
      if (r.labName) set.add(r.labName);
    }
    return Array.from(set);
  }, [results]);

  const availableExamTypes = useMemo(() => {
    const codes = new Set<string>();
    for (const ex of exams) {
      if (ex.examTypeCode) codes.add(ex.examTypeCode);
    }
    return EXAM_TYPES.filter((t) => codes.has(t.code));
  }, [exams]);

  const [selectedCode, setSelectedCode] = useState<string>(biomarkers[0]?.[0] ?? "");
  const [selectedExamType, setSelectedExamType] = useState<string>("ALL");
  const [selectedLab, setSelectedLab] = useState<string>("ALL");

  const activeCode =
    selectedCode && biomarkers.some(([code]) => code === selectedCode)
      ? selectedCode
      : (biomarkers[0]?.[0] ?? "");

  const filtered = useMemo(
    () =>
      results
        .filter((r) => r.biomarkerCode === activeCode)
        .filter((r) => {
          if (selectedExamType === "ALL") return true;
          const parentExam = examById.get(r.examId);
          return parentExam?.examTypeCode === selectedExamType;
        })
        .filter((r) => selectedLab === "ALL" || r.labName === selectedLab)
        .filter((r) => typeof r.valueNumeric === "number")
        .sort((a, b) => a.measuredAt.localeCompare(b.measuredAt)),
    [results, activeCode, selectedExamType, selectedLab, examById]
  );

  if (biomarkers.length === 0) {
    return (
      <div className="card-surface p-8 text-center text-sm text-slate-500">
        Nenhum biomarcador numérico registrado para este perfil ainda. Cadastre um exame para visualizar gráficos de evolução.
      </div>
    );
  }

  const latest = filtered[filtered.length - 1];
  const refMin = latest?.refMin ?? undefined;
  const refMax = latest?.refMax ?? undefined;
  const unit = latest?.unit || "";

  const allYValues = [
    ...filtered.map((f) => f.valueNumeric as number),
    ...(refMin !== undefined ? [refMin] : []),
    ...(refMax !== undefined ? [refMax] : [])
  ];
  const yDomain: [number, number] = computeNiceYDomain(allYValues);

  const chartData = filtered.map((item) => ({
    date: formatDatePtBr(item.measuredAt),
    value: item.valueNumeric,
    lab: item.labName || "Não informado",
    isOutOfRange: item.isOutOfRange,
    refRange:
      item.refMin !== null && item.refMax !== null
        ? `${item.refMin} – ${item.refMax} ${item.unit}`
        : "Sem referência"
  }));

  return (
    <div className="card-surface space-y-4 p-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <select
            aria-label="Selecionar biomarcador"
            value={activeCode}
            onChange={(e) => setSelectedCode(e.target.value)}
            className="input-field sm:w-auto sm:min-w-[180px]"
          >
            {biomarkers.map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por tipo de exame"
            value={selectedExamType}
            onChange={(e) => setSelectedExamType(e.target.value)}
            className="input-field sm:w-auto sm:min-w-[200px]"
          >
            <option value="ALL">Todos os tipos de exame</option>
            {availableExamTypes.map((t) => (
              <option key={t.code} value={t.code}>
                {t.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por laboratório"
            value={selectedLab}
            onChange={(e) => setSelectedLab(e.target.value)}
            className="input-field sm:w-auto sm:min-w-[180px]"
          >
            <option value="ALL">Todos os laboratórios</option>
            {labs.map((lab) => (
              <option key={lab} value={lab}>
                {lab}
              </option>
            ))}
          </select>
        </div>

        {latest && (
          <div className="text-right text-xs">
            <p className="font-semibold">
              Último valor:{" "}
              <span className={latest.isOutOfRange ? "text-rose-600" : "text-teal-700 dark:text-teal-400"}>
                {latest.valueNumeric} {unit}
              </span>
            </p>
            <p className="text-slate-600 dark:text-slate-300">
              Faixa de referência: {refMin ?? "—"} a {refMax ?? "—"} {unit}
            </p>
          </div>
        )}
      </div>

      {chartData.length === 0 ? (
        <p className="py-8 text-center text-xs text-slate-500">
          Sem medições numéricas para o filtro selecionado.
        </p>
      ) : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 18, right: 32, left: 10, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.35} />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 12, fill: "#94a3b8" }}
                padding={{ left: 20, right: 20 }}
              />
              <YAxis tick={{ fontSize: 12, fill: "#94a3b8" }} domain={yDomain} />
              <Tooltip
                formatter={(value: unknown) => [`${value} ${unit}`, "Resultado"]}
                labelFormatter={(label) => `Coleta: ${label}`}
              />
              {refMin !== undefined && refMax !== undefined && (
                <ReferenceArea
                  y1={refMin}
                  y2={refMax}
                  fill="#14b8a6"
                  fillOpacity={0.14}
                  strokeOpacity={0}
                />
              )}
              {refMin !== undefined && (
                <ReferenceLine
                  y={refMin}
                  stroke="#14b8a6"
                  strokeDasharray="6 4"
                  strokeWidth={1.5}
                  label={{
                    value: `Mín: ${refMin}`,
                    position: "insideBottomRight",
                    fill: "#14b8a6",
                    fontSize: 11,
                    fontWeight: 600
                  }}
                />
              )}
              {refMax !== undefined && (
                <ReferenceLine
                  y={refMax}
                  stroke="#fb7185"
                  strokeDasharray="6 4"
                  strokeWidth={1.5}
                  label={{
                    value: `Máx: ${refMax}`,
                    position: "insideTopRight",
                    fill: "#fb7185",
                    fontSize: 11,
                    fontWeight: 600
                  }}
                />
              )}
              <Line
                type="monotone"
                dataKey="value"
                stroke="#0d9488"
                strokeWidth={2.5}
                isAnimationActive={false}
                connectNulls
                dot={(props) => {
                  const { cx, cy, payload } = props;
                  if (typeof cx !== "number" || typeof cy !== "number") return <g key={cx} />;
                  return (
                    <circle
                      key={`${cx}-${cy}`}
                      cx={cx}
                      cy={cy}
                      r={5}
                      fill={payload?.isOutOfRange ? "#e11d48" : "#0d9488"}
                      stroke="#ffffff"
                      strokeWidth={2}
                    />
                  );
                }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <p className="text-xs text-slate-600 dark:text-slate-300">
        Faixa verde sombreada representa os limites mínimo e máximo informados pelo laboratório. Pontos em vermelho indicam valor fora dessa faixa — apenas para visualização organizacional.
      </p>
    </div>
  );
}
