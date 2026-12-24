import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View
} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { Camera, FileText, Plus, Sparkles, Trash2, X } from "lucide-react-native";
import {
  EXAM_TYPES,
  MAX_DOCUMENT_SIZE_BYTES,
  computeIsOutOfRange,
  normalizeBiomarkerName,
  type Exam,
  type ExamExtractionResponse,
  type ExamResult,
  type ExamResultInput
} from "@saude-familiar/core";
import { MobileLabSelect, MobileProfessionalSelect } from "@/components/EntitySelectors";
import { MobileDatePickerField } from "@/components/MobileDatePickerField";
import { extractExamViaApi, type MobilePickedFile } from "@/lib/api-client";
import { useMobileApp } from "@/lib/mobile-context";

interface EditableRow {
  rawName: string;
  valueNumeric: string;
  unit: string;
  refMin: string;
  refMax: string;
}

interface ExamReviewModalProps {
  visible: boolean;
  editingExam?: Exam | null;
  editingResults?: ExamResult[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export function ExamReviewModal({
  visible,
  editingExam,
  editingResults,
  onClose,
  onSaved
}: ExamReviewModalProps) {
  const { user, isDemo, colors, repository, activeFamily, activeProfile, getIdToken, syncState } =
    useMobileApp();

  const [pickedFile, setPickedFile] = useState<MobilePickedFile | null>(null);
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);

  const [title, setTitle] = useState(editingExam?.title ?? "");
  const [category, setCategory] = useState<"lab" | "imaging" | "clinical_report">(
    editingExam?.category ?? "lab"
  );
  const [examTypeCode, setExamTypeCode] = useState(editingExam?.examTypeCode ?? "PAINEL_MULTIPLO");
  const [examDate, setExamDate] = useState(
    editingExam?.examDate ?? new Date().toISOString().slice(0, 10)
  );
  const [labId, setLabId] = useState(editingExam?.labId);
  const [labName, setLabName] = useState(editingExam?.labName);
  const [professionalId, setProfessionalId] = useState(editingExam?.professionalId);
  const [professionalName, setProfessionalName] = useState(editingExam?.professionalName);
  const [summary, setSummary] = useState(editingExam?.summary ?? "");
  const [rows, setRows] = useState<EditableRow[]>(() =>
    (editingResults ?? []).map((r) => ({
      rawName: r.rawName,
      valueNumeric:
        r.valueNumeric !== null && r.valueNumeric !== undefined ? String(r.valueNumeric) : "",
      unit: r.unit ?? "",
      refMin: r.refMin !== null && r.refMin !== undefined ? String(r.refMin) : "",
      refMax: r.refMax !== null && r.refMax !== undefined ? String(r.refMax) : ""
    }))
  );
  const [saving, setSaving] = useState(false);

  async function pickPdfOrImage() {
    const res = await DocumentPicker.getDocumentAsync({
      type: ["application/pdf", "image/jpeg", "image/png", "image/webp"],
      copyToCacheDirectory: true
    });
    if (res.canceled || !res.assets?.[0]) return;
    const asset = res.assets[0];
    if (asset.size && asset.size > MAX_DOCUMENT_SIZE_BYTES) {
      Alert.alert("Arquivo muito grande", "O limite máximo é 10 MB.");
      return;
    }
    setPickedFile({
      uri: asset.uri,
      name: asset.name,
      mimeType: asset.mimeType || "application/pdf",
      size: asset.size
    });
  }

  async function takePhoto() {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        "Permissão de câmera",
        "Habilite o acesso à câmera nas configurações do Android para fotografar exames."
      );
      return;
    }
    const res = await ImagePicker.launchCameraAsync({ quality: 0.8 });
    if (res.canceled || !res.assets?.[0]) return;
    const asset = res.assets[0];
    setPickedFile({
      uri: asset.uri,
      name: asset.fileName || `exame-${Date.now()}.jpg`,
      mimeType: asset.mimeType || "image/jpeg",
      size: asset.fileSize
    });
  }

  async function handleExtract() {
    if (!pickedFile) {
      setWarning("Selecione um PDF ou fotografe o exame primeiro.");
      return;
    }
    if (!privacyConsent) {
      setWarning("Ative a ciência de privacidade antes de usar a extração assistida.");
      return;
    }
    if (!isDemo && !syncState.isConnected) {
      setWarning("Sem conexão no momento. Preencha os valores manualmente abaixo.");
      return;
    }
    setWarning(null);
    setExtracting(true);
    try {
      let data: ExamExtractionResponse;
      if (isDemo) {
        data = {
          examDate: new Date().toISOString().slice(0, 10),
          suggestedTitle: pickedFile.name.replace(/\.[^.]+$/, ""),
          suggestedCategory: "lab",
          suggestedExamTypeCode: "PAINEL_MULTIPLO",
          suggestedLabName: "Fleury",
          summary: "Prévia simulada no Modo Demonstração.",
          warnings: [
            "Modo Demonstração ativo: valores abaixo são fictícios. Conecte sua conta e configure a URL da API Web para extrair PDFs reais via Gemini."
          ],
          biomarkers: [
            {
              rawName: "TSH Ultra-sensível",
              biomarkerCode: "TSH",
              biomarkerStandardName: "TSH",
              valueNumeric: 2.1,
              valueText: "2,1",
              unit: "µUI/mL",
              refMin: 0.7,
              refMax: 4.5,
              isOutOfRange: false,
              confidence: "high"
            }
          ]
        };
      } else {
        const token = await getIdToken();
        if (!token) throw new Error("Sessão expirada.");
        data = await extractExamViaApi({ file: pickedFile, idToken: token });
      }

      if (data.examDate) setExamDate(data.examDate);
      if (data.suggestedTitle) setTitle(data.suggestedTitle);
      setCategory(data.suggestedCategory);
      setExamTypeCode(data.suggestedExamTypeCode || "PAINEL_MULTIPLO");
      if (data.summary) setSummary(data.summary);
      if (data.warnings.length > 0) setWarning(data.warnings.join(" "));
      setRows(
        data.biomarkers.map((b) => ({
          rawName: b.rawName,
          valueNumeric: b.valueNumeric !== null ? String(b.valueNumeric) : "",
          unit: b.unit || "",
          refMin: b.refMin !== null ? String(b.refMin) : "",
          refMax: b.refMax !== null ? String(b.refMax) : ""
        }))
      );
    } catch (err) {
      setWarning(
        err instanceof Error
          ? err.message
          : "Não foi possível extrair automaticamente. Continue manualmente."
      );
    } finally {
      setExtracting(false);
    }
  }

  async function handleSave() {
    if (!user || !activeFamily || !activeProfile) return;
    if (!title.trim()) {
      Alert.alert("Título obrigatório", "Informe um título para o exame ou laudo.");
      return;
    }
    setSaving(true);
    try {
      const selectedType = EXAM_TYPES.find((t) => t.code === examTypeCode);
      const results: ExamResultInput[] = rows
        .filter((r) => r.rawName.trim())
        .map((r) => {
          const norm = normalizeBiomarkerName(r.rawName);
          const vNum = r.valueNumeric.trim() ? Number(r.valueNumeric.replace(",", ".")) : null;
          const rMin = r.refMin.trim() ? Number(r.refMin.replace(",", ".")) : null;
          const rMax = r.refMax.trim() ? Number(r.refMax.replace(",", ".")) : null;
          return {
            profileId: activeProfile.id,
            labId,
            labName,
            biomarkerCode: norm.biomarkerCode,
            biomarkerStandardName: norm.biomarkerStandardName,
            rawName: r.rawName.trim(),
            valueNumeric: vNum !== null && !Number.isNaN(vNum) ? vNum : null,
            valueText: r.valueNumeric.trim(),
            unit: r.unit.trim() || norm.defaultUnit || "",
            refMin: rMin !== null && !Number.isNaN(rMin) ? rMin : null,
            refMax: rMax !== null && !Number.isNaN(rMax) ? rMax : null,
            isOutOfRange: computeIsOutOfRange(vNum, rMin, rMax),
            measuredAt: examDate
          };
        });

      await repository.saveExamWithResults(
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
          examTypeLabel: selectedType?.label || "Painel / Múltiplos Exames",
          title: title.trim(),
          examDate,
          summary: summary.trim(),
          notes: ""
        },
        results,
        user.uid
      );
      await onSaved();
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide">
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: colors.bg }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View
          style={[
            styles.header,
            { backgroundColor: colors.card, borderBottomColor: colors.cardBorder }
          ]}
        >
          <Text style={{ fontSize: 16, fontWeight: "700", color: colors.text }}>
            {editingExam ? "Editar Exame / Laudo" : "Novo Exame / Laudo"}
          </Text>
          <Pressable onPress={onClose}>
            <X size={22} color={colors.textMuted} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          {/* Captura + Extração Assistida */}
          <View
            style={[
              styles.aiBox,
              { backgroundColor: colors.primarySoft, borderColor: colors.cardBorder }
            ]}
          >
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Pressable
                onPress={pickPdfOrImage}
                style={[styles.smallBtn, { backgroundColor: colors.card, borderColor: colors.cardBorder, flex: 1 }]}
              >
                <FileText size={15} color={colors.primary} />
                <Text style={{ fontSize: 12, fontWeight: "600", color: colors.text }}>PDF / Galeria</Text>
              </Pressable>
              <Pressable
                onPress={takePhoto}
                style={[styles.smallBtn, { backgroundColor: colors.card, borderColor: colors.cardBorder, flex: 1 }]}
              >
                <Camera size={15} color={colors.primary} />
                <Text style={{ fontSize: 12, fontWeight: "600", color: colors.text }}>Câmera</Text>
              </Pressable>
            </View>

            {pickedFile && (
              <Text style={{ fontSize: 12, color: colors.primaryText, fontWeight: "600" }}>
                Arquivo selecionado: {pickedFile.name}
              </Text>
            )}

            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Switch value={privacyConsent} onValueChange={setPrivacyConsent} />
              <Text style={{ flex: 1, fontSize: 11, color: colors.text }}>
                Estou ciente de que a extração assistida envia o arquivo para a Gemini API apenas para
                sugerir valores nesta tela de conferência.
              </Text>
            </View>

            <Pressable
              onPress={handleExtract}
              disabled={extracting || !pickedFile}
              style={[
                styles.primaryBtn,
                { backgroundColor: colors.primary, opacity: extracting || !pickedFile ? 0.5 : 1 }
              ]}
            >
              <Sparkles size={15} color="#FFFFFF" />
              <Text style={{ color: "#FFFFFF", fontSize: 13, fontWeight: "700" }}>
                {extracting ? "Extraindo..." : "Extrair Biomarcadores com IA"}
              </Text>
            </Pressable>

            {warning && (
              <Text style={{ fontSize: 11, color: colors.warning }}>{warning}</Text>
            )}
          </View>

          <View style={{ gap: 4 }}>
            <Text style={{ fontSize: 12, fontWeight: "700", color: colors.textMuted }}>
              Título do exame ou laudo *
            </Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Ex.: Hemograma e TSH"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
            />
          </View>

          <MobileDatePickerField
            label="Data do Exame *"
            value={examDate}
            onChange={setExamDate}
            mode="date"
          />

          <View style={{ gap: 4 }}>
            <Text style={{ fontSize: 12, fontWeight: "700", color: colors.textMuted }}>
              Categoria
            </Text>
            <View style={{ flexDirection: "row", gap: 6 }}>
              {(
                [
                  ["lab", "Laboratorial"],
                  ["imaging", "Imagem"],
                  ["clinical_report", "Laudo / Relatório"]
                ] as const
              ).map(([val, lbl]) => (
                <Pressable
                  key={val}
                  onPress={() => setCategory(val)}
                  style={{
                    borderWidth: 1,
                    borderRadius: 999,
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    backgroundColor: category === val ? colors.primary : colors.bg,
                    borderColor: colors.cardBorder
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: "600",
                      color: category === val ? "#FFFFFF" : colors.text
                    }}
                  >
                    {lbl}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={{ gap: 4 }}>
            <Text style={{ fontSize: 12, fontWeight: "700", color: colors.textMuted }}>
              Tipo de Exame (opcional / Painel Múltiplo)
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {EXAM_TYPES.map((t) => (
                <Pressable
                  key={t.code}
                  onPress={() => setExamTypeCode(t.code)}
                  style={{
                    borderWidth: 1,
                    borderRadius: 999,
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    backgroundColor: examTypeCode === t.code ? colors.primarySoft : colors.bg,
                    borderColor: colors.cardBorder
                  }}
                >
                  <Text style={{ fontSize: 11, color: colors.text }}>{t.label}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          <MobileLabSelect
            valueId={labId}
            onChange={(l) => {
              setLabId(l.id);
              setLabName(l.name);
            }}
          />

          <MobileProfessionalSelect
            label="Médico Solicitante / Responsável"
            valueId={professionalId}
            onChange={(p) => {
              setProfessionalId(p.id);
              setProfessionalName(p.name);
            }}
          />

          <TextInput
            value={summary}
            onChangeText={setSummary}
            multiline
            placeholder="Resumo objetivo (opcional)"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { minHeight: 60, backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
          />

          {/* Biomarcadores */}
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ fontSize: 14, fontWeight: "700", color: colors.text }}>Biomarcadores</Text>
            <Pressable
              onPress={() =>
                setRows((prev) => [
                  ...prev,
                  { rawName: "", valueNumeric: "", unit: "", refMin: "", refMax: "" }
                ])
              }
              style={[styles.smallBtn, { borderColor: colors.cardBorder, backgroundColor: colors.card }]}
            >
              <Plus size={14} color={colors.primary} />
              <Text style={{ fontSize: 12, fontWeight: "600", color: colors.text }}>Adicionar</Text>
            </Pressable>
          </View>

          {rows.map((row, idx) => (
            <View
              key={idx}
              style={[styles.rowCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={{ fontSize: 11, fontWeight: "700", color: colors.textMuted }}>
                  Biomarcador #{idx + 1}
                </Text>
                <Pressable onPress={() => setRows((prev) => prev.filter((_, i) => i !== idx))}>
                  <Trash2 size={16} color={colors.danger} />
                </Pressable>
              </View>
              <TextInput
                value={row.rawName}
                onChangeText={(v) =>
                  setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, rawName: v } : r)))
                }
                placeholder="Nome (ex.: TSH Ultra-sensível)"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
              />
              <View style={{ flexDirection: "row", gap: 6 }}>
                <TextInput
                  value={row.valueNumeric}
                  onChangeText={(v) =>
                    setRows((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, valueNumeric: v } : r))
                    )
                  }
                  placeholder="Valor"
                  keyboardType="decimal-pad"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, { flex: 1, backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
                />
                <TextInput
                  value={row.unit}
                  onChangeText={(v) =>
                    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, unit: v } : r)))
                  }
                  placeholder="Unidade"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, { flex: 1, backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
                />
              </View>
              <View style={{ flexDirection: "row", gap: 6 }}>
                <TextInput
                  value={row.refMin}
                  onChangeText={(v) =>
                    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, refMin: v } : r)))
                  }
                  placeholder="Ref. Mín"
                  keyboardType="decimal-pad"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, { flex: 1, backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
                />
                <TextInput
                  value={row.refMax}
                  onChangeText={(v) =>
                    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, refMax: v } : r)))
                  }
                  placeholder="Ref. Máx"
                  keyboardType="decimal-pad"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, { flex: 1, backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
                />
              </View>
            </View>
          ))}

          <Pressable
            onPress={handleSave}
            disabled={saving}
            style={[styles.primaryBtn, { backgroundColor: colors.primary, marginTop: 8 }]}
          >
            <Text style={{ color: "#FFFFFF", fontSize: 15, fontWeight: "700" }}>
              {saving ? "Salvando..." : "Confirmar e Salvar Exame"}
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 48,
    paddingBottom: 14,
    borderBottomWidth: 1
  },
  body: { padding: 16, gap: 12, paddingBottom: 40 },
  aiBox: { borderWidth: 1, borderRadius: 16, padding: 12, gap: 10 },
  smallBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8
  },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 12,
    paddingVertical: 13
  },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14 },
  rowCard: { borderWidth: 1, borderRadius: 14, padding: 10, gap: 8 }
});
