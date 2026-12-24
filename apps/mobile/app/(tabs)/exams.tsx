import React, { useCallback, useEffect, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import * as Linking from "expo-linking";
import { useLocalSearchParams } from "expo-router";
import { ExternalLink, FileText, Pencil, Plus, Trash2, TrendingUp } from "lucide-react-native";
import {
  formatDatePtBr,
  type Exam,
  type ExamResult,
  type HealthDocument
} from "@saude-familiar/core";
import { ExamReviewModal } from "@/components/ExamReviewModal";
import { HeaderBar } from "@/components/HeaderBar";
import { MobileBiomarkerChart } from "@/components/MobileBiomarkerChart";
import { useMobileApp } from "@/lib/mobile-context";

export default function ExamsScreen() {
  const params = useLocalSearchParams<{ novo?: string }>();
  const { user, colors, repository, activeFamily, activeProfile, canEdit, triggerSync } = useMobileApp();

  const [tab, setTab] = useState<"files" | "charts">("files");
  const [categoryFilter, setCategoryFilter] = useState<"all" | Exam["category"]>("all");
  const [labFilter, setLabFilter] = useState<string>("all");
  const [exams, setExams] = useState<Exam[]>([]);
  const [results, setResults] = useState<ExamResult[]>([]);
  const [documents, setDocuments] = useState<HealthDocument[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<Exam | null>(null);

  const loadAll = useCallback(async () => {
    if (!activeFamily || !activeProfile) return;
    const [exList, resList, docList] = await Promise.all([
      repository.listExams(activeFamily.id, activeProfile.id),
      repository.listExamResults(activeFamily.id, activeProfile.id),
      repository.listDocuments(activeFamily.id, activeProfile.id)
    ]);
    setExams(exList);
    setResults(resList);
    setDocuments(docList);
  }, [activeFamily, activeProfile, repository]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (params.novo === "1") {
      setEditingExam(null);
      setModalOpen(true);
    }
  }, [params.novo]);

  async function onRefresh() {
    setRefreshing(true);
    await triggerSync();
    await loadAll();
    setRefreshing(false);
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <HeaderBar />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: colors.text }]}>Exames e Laudos</Text>
          {canEdit && (
            <Pressable
              onPress={() => {
                setEditingExam(null);
                setModalOpen(true);
              }}
              style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
            >
              <Plus size={15} color="#FFFFFF" />
              <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "700" }}>Novo Exame</Text>
            </Pressable>
          )}
        </View>

        <View style={{ flexDirection: "row", gap: 8 }}>
          <Pressable
            onPress={() => setTab("files")}
            style={[
              styles.tabBtn,
              {
                backgroundColor: tab === "files" ? colors.primary : colors.card,
                borderColor: colors.cardBorder
              }
            ]}
          >
            <FileText size={14} color={tab === "files" ? "#FFFFFF" : colors.text} />
            <Text style={{ fontSize: 12, fontWeight: "700", color: tab === "files" ? "#FFFFFF" : colors.text }}>
              Arquivos ({exams.length})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setTab("charts")}
            style={[
              styles.tabBtn,
              {
                backgroundColor: tab === "charts" ? colors.primary : colors.card,
                borderColor: colors.cardBorder
              }
            ]}
          >
            <TrendingUp size={14} color={tab === "charts" ? "#FFFFFF" : colors.text} />
            <Text style={{ fontSize: 12, fontWeight: "700", color: tab === "charts" ? "#FFFFFF" : colors.text }}>
              Gráficos ({results.length})
            </Text>
          </Pressable>
        </View>

        {tab === "charts" ? (
          <MobileBiomarkerChart exams={exams} results={results} />
        ) : (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {(
                [
                  ["all", "Todos"],
                  ["lab", "Laboratoriais"],
                  ["imaging", "Imagem"],
                  ["clinical_report", "Laudos"]
                ] as const
              ).map(([val, lbl]) => (
                <Pressable
                  key={val}
                  onPress={() => setCategoryFilter(val)}
                  style={{
                    borderWidth: 1,
                    borderRadius: 999,
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    backgroundColor: categoryFilter === val ? colors.primary : colors.card,
                    borderColor: colors.cardBorder
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: "600",
                      color: categoryFilter === val ? "#FFFFFF" : colors.text
                    }}
                  >
                    {lbl}
                  </Text>
                </Pressable>
              ))}
              {Array.from(new Set(exams.map((e) => e.labName).filter(Boolean) as string[])).map(
                (ln) => (
                  <Pressable
                    key={ln}
                    onPress={() => setLabFilter((prev) => (prev === ln ? "all" : ln))}
                    style={{
                      borderWidth: 1,
                      borderRadius: 999,
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      backgroundColor: labFilter === ln ? colors.primarySoft : colors.card,
                      borderColor: colors.cardBorder
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: "600", color: colors.text }}>
                      {ln}
                    </Text>
                  </Pressable>
                )
              )}
            </ScrollView>

            {exams.filter(
              (e) =>
                (categoryFilter === "all" || e.category === categoryFilter) &&
                (labFilter === "all" || e.labName === labFilter)
            ).length === 0 ? (
              <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                <Text style={{ fontSize: 13, color: colors.textMuted, textAlign: "center" }}>
                  Nenhum exame ou laudo encontrado para este filtro.
                </Text>
              </View>
            ) : (
              exams
                .filter(
                  (e) =>
                    (categoryFilter === "all" || e.category === categoryFilter) &&
                    (labFilter === "all" || e.labName === labFilter)
                )
                .map((exam) => {
            const markers = results.filter((r) => r.examId === exam.id);
            const docs = documents.filter(
              (d) => d.relatedCollection === "exams" && d.relatedId === exam.id
            );
            return (
              <View
                key={exam.id}
                style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
              >
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 11, fontWeight: "700", color: colors.primaryText }}>
                      {formatDatePtBr(exam.examDate)}
                      {exam.labName ? ` • ${exam.labName}` : ""}
                    </Text>
                    <Text style={{ fontSize: 15, fontWeight: "700", color: colors.text }}>
                      {exam.title}
                    </Text>
                    {exam.professionalName && (
                      <Text style={{ fontSize: 12, color: colors.textMuted }}>
                        Solicitante: {exam.professionalName}
                      </Text>
                    )}
                  </View>
                  <View style={{ flexDirection: "row", gap: 6 }}>
                    <Pressable
                      onPress={() => {
                        setEditingExam(exam);
                        setModalOpen(true);
                      }}
                      style={{ padding: 6 }}
                    >
                      <Pencil size={16} color={colors.textMuted} />
                    </Pressable>
                    <Pressable
                      onPress={async () => {
                        if (!user || !activeFamily) return;
                        await repository.deleteExam(activeFamily.id, exam.id, user.uid);
                        await loadAll();
                      }}
                      style={{ padding: 6 }}
                    >
                      <Trash2 size={16} color={colors.danger} />
                    </Pressable>
                  </View>
                </View>

                {markers.length > 0 && (
                  <View style={styles.pillWrap}>
                    {markers.map((m) => (
                      <View
                        key={m.id}
                        style={[
                          styles.pill,
                          { backgroundColor: m.isOutOfRange ? colors.dangerSoft : colors.bg }
                        ]}
                      >
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: "600",
                            color: m.isOutOfRange ? colors.danger : colors.text
                          }}
                        >
                          {m.biomarkerStandardName}: {m.valueNumeric ?? m.valueText} {m.unit}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}

                {docs.map((doc) => (
                  <Pressable
                    key={doc.id}
                    onPress={() => {
                      if (doc.downloadUrl) void Linking.openURL(doc.downloadUrl);
                    }}
                    style={[styles.docRow, { borderColor: colors.cardBorder }]}
                  >
                    <ExternalLink size={14} color={colors.primary} />
                    <Text style={{ fontSize: 12, color: colors.primaryText }} numberOfLines={1}>
                      {doc.fileName}
                    </Text>
                  </Pressable>
                ))}
              </View>
            );
          })
            )}
          </>
        )}
      </ScrollView>

      {modalOpen && (
        <ExamReviewModal
          key={editingExam?.id ?? "new-exam"}
          visible={modalOpen}
          editingExam={editingExam}
          editingResults={editingExam ? results.filter((r) => r.examId === editingExam.id) : undefined}
          onClose={() => {
            setModalOpen(false);
            setEditingExam(null);
          }}
          onSaved={loadAll}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 14, paddingBottom: 40, gap: 12 },
  titleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 20, fontWeight: "800" },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10
  },
  tabBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 9
  },
  card: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 8 },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  pillWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  pill: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  docRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 10,
    padding: 8
  }
});
