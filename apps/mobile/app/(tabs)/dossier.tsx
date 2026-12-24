import React, { useCallback, useEffect, useState } from "react";
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { File, Paths } from "expo-file-system";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { FileHeart, Printer, Share2, ShieldCheck } from "lucide-react-native";
import {
  NON_DIAGNOSTIC_DISCLAIMER,
  formatAgeLabel,
  groupFamilyHistoryByKinship,
  type Appointment,
  type Exam,
  type ExamResult,
  type FamilyHistoryItem,
  type Medication,
  type SurgeryHospitalization,
  type Vaccine
} from "@saude-familiar/core";
import { HeaderBar } from "@/components/HeaderBar";
import { buildDossierHtml } from "@/lib/dossier-html";
import { useMobileApp } from "@/lib/mobile-context";

export default function DossierScreen() {
  const { colors, repository, activeFamily, activeProfile } = useMobileApp();
  const [medications, setMedications] = useState<Medication[]>([]);
  const [vaccines, setVaccines] = useState<Vaccine[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [examResults, setExamResults] = useState<ExamResult[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [surgeries, setSurgeries] = useState<SurgeryHospitalization[]>([]);
  const [familyHistory, setFamilyHistory] = useState<FamilyHistoryItem[]>([]);
  const [exporting, setExporting] = useState(false);

  const loadAll = useCallback(async () => {
    if (!activeFamily || !activeProfile) return;
    const [m, v, e, r, a, s, fh] = await Promise.all([
      repository.listMedications(activeFamily.id, activeProfile.id),
      repository.listVaccines(activeFamily.id, activeProfile.id),
      repository.listExams(activeFamily.id, activeProfile.id),
      repository.listExamResults(activeFamily.id, activeProfile.id),
      repository.listAppointments(activeFamily.id, activeProfile.id),
      repository.listSurgeriesHospitalizations(activeFamily.id, activeProfile.id),
      repository.listFamilyHistory(activeFamily.id, activeProfile.id)
    ]);
    setMedications(m);
    setVaccines(v);
    setExams(e);
    setExamResults(r);
    setAppointments(a);
    setSurgeries(s);
    setFamilyHistory(fh);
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
      familyHistory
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

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <HeaderBar />

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: colors.text }]}>Dossiê Clínico</Text>
          <View style={{ flexDirection: "row", gap: 6 }}>
            <Pressable
              onPress={() => void handlePrintPdf()}
              disabled={exporting || !activeProfile}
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
              disabled={exporting || !activeProfile}
              style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
            >
              <Share2 size={15} color="#FFFFFF" />
              <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "700" }}>
                {exporting ? "Gerando..." : "Compartilhar"}
              </Text>
            </Pressable>
          </View>
        </View>

        {activeProfile && (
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

            {activeProfile.showPerinatalInSummary && activeProfile.perinatalHistory && (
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

            <Text style={[styles.section, { color: colors.primaryText }]}>
              MEDICAÇÕES EM USO ({activeMeds.length})
            </Text>
            {activeMeds.map((m) => (
              <Text key={m.id} style={{ fontSize: 12, color: colors.text }}>
                • {m.name} — {m.dosage} ({m.frequency}){m.reason ? ` • ${m.reason}` : ""}
              </Text>
            ))}

            <Text style={[styles.section, { color: colors.primaryText }]}>
              HISTÓRICO FAMILIAR (AGRUPADO)
            </Text>
            {Object.keys(groupedFh).length === 0 ? (
              <Text style={{ fontSize: 12, color: colors.textMuted }}>Nenhum antecedente registrado.</Text>
            ) : (
              Object.entries(groupedFh).map(([kinship, list]) => (
                <Text key={kinship} style={{ fontSize: 12, color: colors.text }}>
                  <Text style={{ fontWeight: "700" }}>{kinship}: </Text>
                  {list.map((i) => i.conditionLabel).join(", ")}
                </Text>
              ))
            )}

            <View style={[styles.disclaimer, { backgroundColor: colors.bg }]}>
              <ShieldCheck size={15} color={colors.primary} />
              <Text style={{ flex: 1, fontSize: 11, color: colors.textMuted }}>
                {NON_DIAGNOSTIC_DISCLAIMER}
              </Text>
            </View>
          </View>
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
  card: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 8 },
  section: { fontSize: 11, fontWeight: "800", marginTop: 6 },
  disclaimer: { flexDirection: "row", gap: 6, borderRadius: 10, padding: 10, marginTop: 8 }
});
