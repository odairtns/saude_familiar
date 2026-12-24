import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Line, Polyline, Rect, Text as SvgText } from "react-native-svg";
import { EXAM_TYPES, formatDatePtBr, type Exam, type ExamResult } from "@saude-familiar/core";
import { useMobileApp } from "@/lib/mobile-context";

interface MobileBiomarkerChartProps {
  exams: Exam[];
  results: ExamResult[];
}

export function MobileBiomarkerChart({ exams, results }: MobileBiomarkerChartProps) {
  const { colors } = useMobileApp();

  const examById = useMemo(() => {
    const map = new Map<string, Exam>();
    for (const ex of exams) map.set(ex.id, ex);
    return map;
  }, [exams]);

  const biomarkers = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of results) map.set(r.biomarkerCode, r.biomarkerStandardName);
    return Array.from(map.entries());
  }, [results]);

  const labs = useMemo(() => {
    const set = new Set<string>();
    for (const r of results) if (r.labName) set.add(r.labName);
    return Array.from(set);
  }, [results]);

  const availableTypes = useMemo(() => {
    const codes = new Set(exams.map((e) => e.examTypeCode));
    return EXAM_TYPES.filter((t) => codes.has(t.code));
  }, [exams]);

  const [selectedCode, setSelectedCode] = useState(biomarkers[0]?.[0] ?? "");
  const [selectedType, setSelectedType] = useState("ALL");
  const [selectedLab, setSelectedLab] = useState("ALL");

  const activeCode =
    selectedCode && biomarkers.some(([c]) => c === selectedCode)
      ? selectedCode
      : (biomarkers[0]?.[0] ?? "");

  const filtered = useMemo(
    () =>
      results
        .filter((r) => r.biomarkerCode === activeCode)
        .filter((r) => selectedType === "ALL" || examById.get(r.examId)?.examTypeCode === selectedType)
        .filter((r) => selectedLab === "ALL" || r.labName === selectedLab)
        .filter((r) => typeof r.valueNumeric === "number")
        .sort((a, b) => a.measuredAt.localeCompare(b.measuredAt)),
    [results, activeCode, selectedType, selectedLab, examById]
  );

  if (biomarkers.length === 0) {
    return (
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <Text style={{ fontSize: 13, color: colors.textMuted, textAlign: "center" }}>
          Nenhum biomarcador numérico registrado ainda.
        </Text>
      </View>
    );
  }

  const latest = filtered[filtered.length - 1];
  const refMin = latest?.refMin ?? undefined;
  const refMax = latest?.refMax ?? undefined;
  const unit = latest?.unit || "";

  const width = 320;
  const height = 210;
  const padLeft = 36;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 28;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const allY = [
    ...filtered.map((f) => f.valueNumeric as number),
    ...(refMin !== undefined ? [refMin] : []),
    ...(refMax !== undefined ? [refMax] : [])
  ];
  const rawMin = allY.length > 0 ? Math.min(...allY) : 0;
  const rawMax = allY.length > 0 ? Math.max(...allY) : 10;
  const margin = Math.max((rawMax - rawMin) * 0.15, 0.5);
  const yMin = Math.max(0, rawMin - margin);
  const yMax = rawMax + margin;

  const toY = (val: number) => padTop + plotH - ((val - yMin) / Math.max(yMax - yMin, 0.001)) * plotH;
  const toX = (idx: number) =>
    filtered.length <= 1
      ? padLeft + plotW / 2
      : padLeft + (idx / (filtered.length - 1)) * plotW;

  const points = filtered.map((item, idx) => `${toX(idx)},${toY(item.valueNumeric as number)}`).join(" ");

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        {biomarkers.map(([code, name]) => (
          <Pressable
            key={code}
            onPress={() => setSelectedCode(code)}
            style={[
              styles.chip,
              {
                backgroundColor: activeCode === code ? colors.primary : colors.bg,
                borderColor: colors.cardBorder
              }
            ]}
          >
            <Text style={{ fontSize: 12, fontWeight: "600", color: activeCode === code ? "#FFF" : colors.text }}>
              {name}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        <Pressable
          onPress={() => setSelectedLab("ALL")}
          style={[
            styles.smallChip,
            { backgroundColor: selectedLab === "ALL" ? colors.primarySoft : colors.bg, borderColor: colors.cardBorder }
          ]}
        >
          <Text style={{ fontSize: 11, color: colors.text }}>Todos Labs</Text>
        </Pressable>
        {labs.map((lab) => (
          <Pressable
            key={lab}
            onPress={() => setSelectedLab(lab)}
            style={[
              styles.smallChip,
              { backgroundColor: selectedLab === lab ? colors.primarySoft : colors.bg, borderColor: colors.cardBorder }
            ]}
          >
            <Text style={{ fontSize: 11, color: colors.text }}>{lab}</Text>
          </Pressable>
        ))}
        {availableTypes.length > 1 && (
          <>
            <Pressable
              onPress={() => setSelectedType("ALL")}
              style={[
                styles.smallChip,
                { backgroundColor: selectedType === "ALL" ? colors.primarySoft : colors.bg, borderColor: colors.cardBorder }
              ]}
            >
              <Text style={{ fontSize: 11, color: colors.text }}>Todos Tipos</Text>
            </Pressable>
            {availableTypes.map((t) => (
              <Pressable
                key={t.code}
                onPress={() => setSelectedType(t.code)}
                style={[
                  styles.smallChip,
                  { backgroundColor: selectedType === t.code ? colors.primarySoft : colors.bg, borderColor: colors.cardBorder }
                ]}
              >
                <Text style={{ fontSize: 11, color: colors.text }}>{t.label}</Text>
              </Pressable>
            ))}
          </>
        )}
      </ScrollView>

      {latest && (
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Text style={{ fontSize: 12, fontWeight: "700", color: latest.isOutOfRange ? colors.danger : colors.primaryText }}>
            Último: {latest.valueNumeric} {unit}
          </Text>
          <Text style={{ fontSize: 11, color: colors.textMuted }}>
            Ref.: {refMin ?? "—"} a {refMax ?? "—"} {unit}
          </Text>
        </View>
      )}

      {filtered.length === 0 ? (
        <Text style={{ fontSize: 12, color: colors.textMuted, textAlign: "center", paddingVertical: 20 }}>
          Sem medições numéricas para o filtro atual.
        </Text>
      ) : (
        <View style={{ alignItems: "center" }}>
          <Svg width={width} height={height}>
            {/* Faixa sombreada de referência */}
            {refMin !== undefined && refMax !== undefined && (
              <Rect
                x={padLeft}
                y={toY(refMax)}
                width={plotW}
                height={Math.max(0, toY(refMin) - toY(refMax))}
                fill="#14B8A6"
                fillOpacity={0.14}
              />
            )}

            {/* Linha tracejada Máx */}
            {refMax !== undefined && (
              <>
                <Line
                  x1={padLeft}
                  y1={toY(refMax)}
                  x2={width - padRight}
                  y2={toY(refMax)}
                  stroke="#E11D48"
                  strokeWidth={1.3}
                  strokeDasharray="5,4"
                />
                <SvgText x={width - padRight - 2} y={toY(refMax) - 4} fontSize={10} fill="#E11D48" textAnchor="end">
                  {`Máx: ${refMax}`}
                </SvgText>
              </>
            )}

            {/* Linha tracejada Mín */}
            {refMin !== undefined && (
              <>
                <Line
                  x1={padLeft}
                  y1={toY(refMin)}
                  x2={width - padRight}
                  y2={toY(refMin)}
                  stroke="#0F766E"
                  strokeWidth={1.3}
                  strokeDasharray="5,4"
                />
                <SvgText x={width - padRight - 2} y={toY(refMin) - 4} fontSize={10} fill="#0F766E" textAnchor="end">
                  {`Mín: ${refMin}`}
                </SvgText>
              </>
            )}

            {/* Eixo Y labels */}
            <SvgText x={4} y={padTop + 4} fontSize={10} fill={colors.textMuted}>
              {yMax.toFixed(1)}
            </SvgText>
            <SvgText x={4} y={padTop + plotH} fontSize={10} fill={colors.textMuted}>
              {yMin.toFixed(1)}
            </SvgText>

            {/* Linha dos valores */}
            {filtered.length > 1 && (
              <Polyline points={points} fill="none" stroke="#0D9488" strokeWidth={2.5} />
            )}

            {/* Pontos */}
            {filtered.map((item, idx) => {
              const cx = toX(idx);
              const cy = toY(item.valueNumeric as number);
              return (
                <React.Fragment key={item.id}>
                  <Circle
                    cx={cx}
                    cy={cy}
                    r={5}
                    fill={item.isOutOfRange ? "#E11D48" : "#0D9488"}
                    stroke="#FFFFFF"
                    strokeWidth={1.5}
                  />
                  <SvgText
                    x={cx}
                    y={height - 6}
                    fontSize={9}
                    fill={colors.textMuted}
                    textAnchor="middle"
                  >
                    {formatDatePtBr(item.measuredAt).slice(0, 5)}
                  </SvgText>
                </React.Fragment>
              );
            })}
          </Svg>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 18, padding: 14, gap: 10 },
  chipRow: { gap: 6 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  smallChip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }
});
