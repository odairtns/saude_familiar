import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import { File, Paths } from "expo-file-system";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { AlertCircle, CheckSquare, FileHeart, Printer, Share2, ShieldCheck, Square } from "lucide-react-native";
import {
  DEFAULT_DOSSIER_SECTIONS,
  NON_DIAGNOSTIC_DISCLAIMER,
  formatAgeLabel,
  formatDatePtBr,
  groupFamilyHistoryByKinship,
  type Appointment,
  type DossierSectionSelection,
  type Exam,
  type ExamResult,
  type FamilyHistoryItem,
  type Medication,
  type Professional,
  type SurgeryHospitalization,
  type Vaccine
} from "@saude-familiar/core";
import { HeaderBar } from "@/components/HeaderBar";
import { buildDossierHtml } from "@/lib/dossier-html";
import { useMobileApp } from "@/lib/mobile-context";

const ALL_SECTION_LABELS: Array<{ key: keyof DossierSectionSelection; label: string }> = [
  { key: "medications", label: "Medicações" },
  { key: "exams", label: "Exames" },
  { key: "surgeries", label: "Cirurgias" },
  { key: "vaccines", label: "Vacinas" },
  { key: "appointments", label: "Consultas" },
  { key: "professionals", label: "Especialistas" },
  { key: "familyHistory", label: "Hist. Familiar" },
  { key: "perinatal", label: "Perinatais" }
];

export default function DossierScreen() {
  const { colors, repository, activeFamily, activeProfile } = useMobileApp();
  const [loading, setLoading] = useState(true);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [vaccines, setVaccines] = useState<Vaccine[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [examResults, setExamResults] = useState<ExamResult[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [surgeries, setSurgeries] = useState<SurgeryHospitalization[]>([]);
  const [familyHistory, setFamilyHistory] = useState<FamilyHistoryItem[]>([]);
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [sections, setSections] = useState<DossierSectionSelection>({
    ...DEFAULT_DOSSIER_SECTIONS,
    perinatal: false
  });
  const [exporting, setExporting] = useState(false);

  const loadAll = useCallback(async () => {
    if (!activeFamily || !activeProfile) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [m, v, e, r, a, s, fh, profs] = await Promise.all([
        repository.listMedications(activeFamily.id, activeProfile.id),
        repository.listVaccines(activeFamily.id, activeProfile.id),
        repository.listExams(activeFamily.id, activeProfile.id),
        repository.listExamResults(activeFamily.id, activeProfile.id),
        repository.listAppointments(activeFamily.id, activeProfile.id),
        repository.listSurgeriesHospitalizations(activeFamily.id, activeProfile.id),
        repository.listFamilyHistory(activeFamily.id, activeProfile.id),
        repository.listProfessionals(activeFamily.id)
      ]);
      setMedications(m);
      setVaccines(v);
      setExams(e);
      setExamResults(r);
      setAppointments(a);
      setSurgeries(s);
      setFamilyHistory(fh);
      setProfessionals(profs);

      const hasPerinatal = Boolean(
        activeProfile.showPerinatalInSummary &&
          activeProfile.perinatalHistory &&
          (activeProfile.profileType === "child" ||
            activeProfile.perinatalHistory.gestation?.gestationWeeks ||
            activeProfile.perinatalHistory.birth?.birthWeightGrams)
      );
      setSections({
        perinatal: hasPerinatal,
        medications: m.some((item) => item.isActive),
        exams: e.length > 0,
        vaccines: v.length > 0,
        surgeries: s.length > 0,
        appointments: a.length > 0,
        professionals: profs.length > 0,
        familyHistory: fh.length > 0
      });
    } finally {
      setLoading(false);
    }
  }, [activeFamily, activeProfile, repository]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  function getDossierHtml(): string | null {
    if (!activeFamily || !activeProfile) return null;
    return buildDossierHtml({
      familyName: activeFamily.name,
      profile: activeProfile,
      medications,
      vaccines,
      exams,
      examResults,
      appointments,
      surgeriesHospitalizations: surgeries,
      familyHistory,
      professionals,
      sections
    });
  }

  async function handleSharePdf() {
    const html = getDossierHtml();
    if (!html || !activeProfile) return;
    setExporting(true);
    try {
      const { uri, base64 } = await Print.printToFileAsync({ html, base64: true });
      const safeSlug = activeProfile.name
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-zA-Z0-9]+/g, "-")
        .toLowerCase();

      let shareUri = uri;
      if (base64) {
        const destFile = new File(
          Paths.cache,
          `dossie-${safeSlug || "perfil"}-${Date.now()}.pdf`
        );
        destFile.write(base64, { encoding: "base64" });
        shareUri = destFile.uri;
      }

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(shareUri, {
          mimeType: "application/pdf",
          ...(Platform.OS === "ios" ? { UTI: "com.adobe.pdf" } : {}),
          dialogTitle: `Dossiê Clínico — ${activeProfile.name}`
        });
      } else {
        await Print.printAsync({ html });
      }
    } catch (err) {
      Alert.alert(
        "Não foi possível compartilhar",
        `${err instanceof Error ? err.message : "Erro ao abrir compartilhamento."}\n\nDica: use o botão "Salvar PDF" para salvar diretamente no dispositivo.`
      );
    } finally {
      setExporting(false);
    }
  }

  async function handlePrintPdf() {
    const html = getDossierHtml();
    if (!html) return;
    setExporting(true);
    try {
      await Print.printAsync({ html });
    } catch (err) {
      Alert.alert("Erro", err instanceof Error ? err.message : "Não foi possível imprimir o PDF.");
    } finally {
      setExporting(false);
    }
  }

  const activeMeds = medications.filter((m) => m.isActive);
  const groupedFh = groupFamilyHistoryByKinship(familyHistory);
  const showPerinatalOption = Boolean(
    activeProfile &&
      (activeProfile.profileType === "child" ||
        (activeProfile.showPerinatalInSummary && activeProfile.perinatalHistory))
  );
  const visibleSections = showPerinatalOption
    ? ALL_SECTION_LABELS
    : ALL_SECTION_LABELS.filter((s) => s.key !== "perinatal");

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <HeaderBar />

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: colors.text }]}>Resumo / Dossiê</Text>
          <View style={{ flexDirection: "row", gap: 6 }}>
            <Pressable
              onPress={() => void handlePrintPdf()}
              disabled={exporting || loading || !activeProfile}
              style={[
                styles.outlineBtn,
                { borderColor: colors.cardBorder, backgroundColor: colors.card, flexDirection: "row", gap: 5 }
              ]}
            >
              <Printer size={15} color={colors.primary} />
              <Text style={{ color: colors.text, fontSize: 12, fontWeight: "700" }}>Salvar PDF</Text>
            </Pressable>
            <Pressable
              onPress={() => void handleSharePdf()}
              disabled={exporting || loading || !activeProfile}
              style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
            >
              <Share2 size={15} color="#FFFFFF" />
              <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "700" }}>
                {exporting ? "Gerando..." : "Compartilhar"}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Seleção de blocos */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={[styles.section, { color: colors.primaryText, marginTop: 0 }]}>
              BLOCOS NO RESUMO E PDF
            </Text>
            <Pressable
              onPress={() => {
                const allChecked = visibleSections.every(({ key }) => sections[key]);
                const nextVal = !allChecked;
                setSections((prev) => {
                  const updated = { ...prev };
                  for (const { key } of visibleSections) {
                    updated[key] = nextVal;
                  }
                  return updated;
                });
              }}
              style={[
                styles.toggleChip,
                { backgroundColor: colors.primarySoft, borderColor: colors.primary }
              ]}
            >
              <Text style={{ fontSize: 11, fontWeight: "700", color: colors.primaryText }}>
                {visibleSections.every(({ key }) => sections[key])
                  ? "Desmarcar todos"
                  : "Marcar todos"}
              </Text>
            </Pressable>
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {visibleSections.map(({ key, label }) => {
              const checked = sections[key];
              return (
                <Pressable
                  key={key}
                  onPress={() => setSections((prev) => ({ ...prev, [key]: !prev[key] }))}
                  style={[
                    styles.toggleChip,
                    {
                      backgroundColor: checked ? colors.primarySoft : colors.bg,
                      borderColor: checked ? colors.primary : colors.cardBorder
                    }
                  ]}
                >
                  {checked ? (
                    <CheckSquare size={14} color={colors.primary} />
                  ) : (
                    <Square size={14} color={colors.textMuted} />
                  )}
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "600",
                      color: checked ? colors.primaryText : colors.textMuted
                    }}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {loading ? (
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder, alignItems: "center", paddingVertical: 28 }]}>
            <ActivityIndicator color={colors.primary} />
            <Text style={{ fontSize: 12, color: colors.textMuted }}>
              Carregando histórico clínico completo...
            </Text>
          </View>
        ) : (
          activeProfile && (
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <FileHeart size={24} color={colors.primary} />
                <View>
                  <Text style={{ fontSize: 17, fontWeight: "800", color: colors.text }}>
                    {activeProfile.name}
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textMuted }}>
                    {formatAgeLabel(activeProfile.birthDate)} • Tipo {activeProfile.bloodType}
                  </Text>
                </View>
              </View>

              <Text style={[styles.section, { color: colors.danger }]}>ALERGIAS</Text>
              <Text style={{ fontSize: 13, color: colors.text }}>
                {activeProfile.allergies.join(", ") || "Nenhuma registrada"}
              </Text>

              <Text style={[styles.section, { color: colors.primaryText }]}>CONDIÇÕES CRÔNICAS</Text>
              <Text style={{ fontSize: 13, color: colors.text }}>
                {activeProfile.chronicConditions.join(", ") || "Nenhuma registrada"}
              </Text>

              {sections.perinatal &&
                activeProfile.showPerinatalInSummary &&
                activeProfile.perinatalHistory && (
                  <>
                    <Text style={[styles.section, { color: colors.primaryText }]}>
                      DADOS GESTACIONAIS E PERINATAIS
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.text }}>
                      Gestação: {activeProfile.perinatalHistory.gestation?.gestationWeeks ?? "—"} sem •
                      Parto: {activeProfile.perinatalHistory.birth?.birthType || "—"} • Peso:{" "}
                      {activeProfile.perinatalHistory.birth?.birthWeightGrams ?? "—"} g
                    </Text>
                  </>
                )}

              {sections.medications && (
                <>
                  <Text style={[styles.section, { color: colors.primaryText }]}>
                    MEDICAÇÕES EM USO ({activeMeds.length})
                  </Text>
                  {activeMeds.length === 0 ? (
                    <Text style={{ fontSize: 12, color: colors.textMuted }}>
                      Nenhuma medicação ativa.
                    </Text>
                  ) : (
                    activeMeds.map((m) => (
                      <View key={m.id} style={{ gap: 2 }}>
                        <Text style={{ fontSize: 12, color: colors.text }}>
                          • <Text style={{ fontWeight: "700" }}>{m.name}</Text> — {m.dosage} (
                          {m.frequency}){m.reason ? ` • ${m.reason}` : ""}
                        </Text>
                        {m.sideEffects ? (
                          <View
                            style={{
                              flexDirection: "row",
                              alignItems: "center",
                              gap: 4,
                              backgroundColor: colors.warningSoft,
                              paddingHorizontal: 8,
                              paddingVertical: 4,
                              borderRadius: 8
                            }}
                          >
                            <AlertCircle size={12} color={colors.warning} />
                            <Text style={{ fontSize: 11, color: colors.warning, flex: 1 }}>
                              Reação adversa: {m.sideEffects}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    ))
                  )}
                </>
              )}

              {sections.surgeries && (
                <>
                  <Text style={[styles.section, { color: colors.primaryText }]}>
                    CIRURGIAS E INTERNAÇÕES ({surgeries.length})
                  </Text>
                  {surgeries.length === 0 ? (
                    <Text style={{ fontSize: 12, color: colors.textMuted }}>Nenhum registro.</Text>
                  ) : (
                    surgeries.map((sh) => (
                      <Text key={sh.id} style={{ fontSize: 12, color: colors.text }}>
                        • {formatDatePtBr(sh.startDate)} — {sh.title} ({sh.hospital})
                      </Text>
                    ))
                  )}
                </>
              )}

              {sections.vaccines && (
                <>
                  <Text style={[styles.section, { color: colors.primaryText }]}>
                    VACINAS ({vaccines.length})
                  </Text>
                  {vaccines.slice(0, 8).map((v) => (
                    <Text key={v.id} style={{ fontSize: 12, color: colors.text }}>
                      • {v.name} ({v.dose}) — {formatDatePtBr(v.appliedDate)}
                    </Text>
                  ))}
                </>
              )}

              {sections.appointments && (
                <>
                  <Text style={[styles.section, { color: colors.primaryText }]}>
                    CONSULTAS E TERAPIAS ({appointments.length})
                  </Text>
                  {appointments.slice(0, 6).map((a) => (
                    <Text key={a.id} style={{ fontSize: 12, color: colors.text }}>
                      • {formatDatePtBr(a.startsAt)} — {a.reason}
                      {a.professionalName ? ` (${a.professionalName})` : ""}
                    </Text>
                  ))}
                </>
              )}

              {sections.professionals && professionals.length > 0 && (
                <>
                  <Text style={[styles.section, { color: colors.primaryText }]}>
                    ESPECIALISTAS ({professionals.length})
                  </Text>
                  {professionals.map((p) => (
                    <Text key={p.id} style={{ fontSize: 12, color: colors.text }}>
                      • {p.name} — {p.specialty}
                    </Text>
                  ))}
                </>
              )}

              {sections.familyHistory && (
                <>
                  <Text style={[styles.section, { color: colors.primaryText }]}>
                    HISTÓRICO FAMILIAR (AGRUPADO)
                  </Text>
                  {Object.keys(groupedFh).length === 0 ? (
                    <Text style={{ fontSize: 12, color: colors.textMuted }}>
                      Nenhum antecedente registrado.
                    </Text>
                  ) : (
                    Object.entries(groupedFh).map(([kinship, list]) => (
                      <Text key={kinship} style={{ fontSize: 12, color: colors.text }}>
                        <Text style={{ fontWeight: "700" }}>{kinship}: </Text>
                        {list.map((i) => i.conditionLabel).join(", ")}
                      </Text>
                    ))
                  )}
                </>
              )}

              <View style={[styles.disclaimer, { backgroundColor: colors.bg }]}>
                <ShieldCheck size={15} color={colors.primary} />
                <Text style={{ flex: 1, fontSize: 11, color: colors.textMuted }}>
                  {NON_DIAGNOSTIC_DISCLAIMER}
                </Text>
              </View>
            </View>
          )
        )}
      </ScrollView>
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
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12
  },
  outlineBtn: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 12
  },
  toggleChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 6
  },
  card: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 8 },
  section: { fontSize: 11, fontWeight: "800", marginTop: 6 },
  disclaimer: { flexDirection: "row", gap: 6, borderRadius: 10, padding: 10, marginTop: 8 }
});
