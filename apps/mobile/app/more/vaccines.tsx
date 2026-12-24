import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Camera, Pencil, Plus, Sparkles, Trash2, X } from "lucide-react-native";
import {
  formatDatePtBr,
  groupVaccines,
  type ExtractedVaccineSuggestion,
  type Vaccine,
  type VaccineExtractionResponse
} from "@saude-familiar/core";
import { MobileDatePickerField } from "@/components/MobileDatePickerField";
import { extractVaccinesViaApi, type MobilePickedFile } from "@/lib/api-client";
import { useMobileApp } from "@/lib/mobile-context";

export default function VaccinesScreen() {
  const params = useLocalSearchParams<{ novo?: string }>();
  const insets = useSafeAreaInsets();
  const { user, isDemo, colors, repository, activeFamily, activeProfile, canEdit, getIdToken } =
    useMobileApp();

  const [vaccines, setVaccines] = useState<Vaccine[]>([]);
  const [showForm, setShowForm] = useState(false);

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState("");
  const [dose, setDose] = useState("");
  const [appliedDate, setAppliedDate] = useState("");
  const [nextDoseDate, setNextDoseDate] = useState("");
  const [lot, setLot] = useState("");
  const [manufacturer, setManufacturer] = useState("");

  // Importação de carteirinha (FR-010)
  const [importOpen, setImportOpen] = useState(false);
  const [pickedFile, setPickedFile] = useState<MobilePickedFile | null>(null);
  const [consent, setConsent] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [extracted, setExtracted] = useState<ExtractedVaccineSuggestion[]>([]);
  const [importMsg, setImportMsg] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    if (!activeFamily || !activeProfile) return;
    setVaccines(await repository.listVaccines(activeFamily.id, activeProfile.id));
  }, [activeFamily, activeProfile, repository]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (params.novo === "1") setShowForm(true);
  }, [params.novo]);

  function resetForm() {
    setEditingId(undefined);
    setName("");
    setDose("");
    setAppliedDate("");
    setNextDoseDate("");
    setLot("");
    setManufacturer("");
  }

  function startEdit(vac: Vaccine) {
    setEditingId(vac.id);
    setName(vac.name);
    setDose(vac.dose);
    setAppliedDate(vac.appliedDate || "");
    setNextDoseDate(vac.nextDoseDate || "");
    setLot(vac.lot || "");
    setManufacturer(vac.manufacturer || "");
    setShowForm(true);
  }

  async function handleSave() {
    if (!user || !activeFamily || !activeProfile || !name.trim() || !dose.trim()) return;
    await repository.saveVaccine(
      activeFamily.id,
      {
        id: editingId,
        profileId: activeProfile.id,
        name: name.trim(),
        dose: dose.trim(),
        appliedDate,
        nextDoseDate,
        lot: lot.trim() || undefined,
        manufacturer: manufacturer.trim() || undefined,
        notes: ""
      },
      user.uid
    );
    resetForm();
    setShowForm(false);
    await loadAll();
  }

  async function pickCardImage(useCamera: boolean) {
    if (useCamera) {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert("Permissão necessária", "Libere a câmera nas configurações do Android.");
        return;
      }
      const res = await ImagePicker.launchCameraAsync({ quality: 0.8 });
      if (res.canceled || !res.assets?.[0]) return;
      const a = res.assets[0];
      setPickedFile({
        uri: a.uri,
        name: a.fileName || `carteirinha-${Date.now()}.jpg`,
        mimeType: a.mimeType || "image/jpeg"
      });
    } else {
      const res = await ImagePicker.launchImageLibraryAsync({ quality: 0.8 });
      if (res.canceled || !res.assets?.[0]) return;
      const a = res.assets[0];
      setPickedFile({
        uri: a.uri,
        name: a.fileName || `carteirinha-${Date.now()}.jpg`,
        mimeType: a.mimeType || "image/jpeg"
      });
    }
  }

  async function runExtraction() {
    if (!pickedFile || !consent) {
      setImportMsg("Selecione uma foto e marque a ciência de privacidade.");
      return;
    }
    setImportMsg(null);
    setExtracting(true);
    try {
      let data: VaccineExtractionResponse;
      if (isDemo) {
        data = {
          warnings: ["Modo Demo: vacinas fictícias de exemplo para conferência em lote."],
          vaccines: [
            {
              name: "Pentavalente",
              dose: "1ª dose",
              appliedDate: "2022-07-14",
              nextDoseDate: "",
              lot: "PNT-22",
              manufacturer: "Bio-Manguinhos",
              location: "UBS Exemplo",
              notes: ""
            }
          ]
        };
      } else {
        const token = await getIdToken();
        if (!token) throw new Error("Sessão expirada.");
        data = await extractVaccinesViaApi({ file: pickedFile, idToken: token });
      }
      if (data.warnings.length > 0) setImportMsg(data.warnings.join(" "));
      setExtracted(data.vaccines);
    } catch (err) {
      setImportMsg(err instanceof Error ? err.message : "Erro ao ler carteirinha.");
    } finally {
      setExtracting(false);
    }
  }

  async function saveExtracted() {
    if (!user || !activeFamily || !activeProfile) return;
    for (const row of extracted) {
      if (!row.name.trim()) continue;
      await repository.saveVaccine(
        activeFamily.id,
        {
          profileId: activeProfile.id,
          name: row.name.trim(),
          dose: row.dose.trim() || "Dose única",
          appliedDate: row.appliedDate,
          nextDoseDate: row.nextDoseDate,
          lot: row.lot || undefined,
          manufacturer: row.manufacturer || undefined,
          location: row.location || undefined,
          notes: row.notes
        },
        user.uid
      );
    }
    setImportOpen(false);
    setExtracted([]);
    setPickedFile(null);
    await loadAll();
  }

  const { pendingOrUpcoming, applied } = groupVaccines(vaccines);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={[styles.scroll, { paddingBottom: Math.max(insets.bottom, 20) + 24 }]}
    >
      {canEdit && (
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Pressable
            onPress={() => setImportOpen(true)}
            style={[styles.outlineBtn, { borderColor: colors.cardBorder, flex: 1 }]}
          >
            <Camera size={15} color={colors.primary} />
            <Text style={{ fontSize: 12, fontWeight: "700", color: colors.text }}>Foto Carteirinha</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              resetForm();
              setShowForm((v) => !v);
            }}
            style={[styles.primaryBtn, { backgroundColor: colors.primary, flex: 1 }]}
          >
            <Plus size={15} color="#FFFFFF" />
            <Text style={{ fontSize: 12, fontWeight: "700", color: "#FFFFFF" }}>Nova Vacina</Text>
          </Pressable>
        </View>
      )}

      {showForm && (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ fontSize: 15, fontWeight: "700", color: colors.text }}>
              {editingId ? "Editar Vacina" : "Nova Vacina"}
            </Text>
            <Pressable
              onPress={() => {
                resetForm();
                setShowForm(false);
              }}
              style={{ padding: 4 }}
            >
              <X size={18} color={colors.textMuted} />
            </Pressable>
          </View>

          <View style={{ gap: 4 }}>
            <Text style={[styles.label, { color: colors.textMuted }]}>Vacina *</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Ex.: Pentavalente"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
            />
          </View>

          <View style={{ gap: 4 }}>
            <Text style={[styles.label, { color: colors.textMuted }]}>Dose *</Text>
            <TextInput
              value={dose}
              onChangeText={setDose}
              placeholder="Ex.: 1ª dose / Reforço"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
            />
          </View>

          <MobileDatePickerField
            label="Data de Aplicação"
            value={appliedDate}
            onChange={setAppliedDate}
            mode="date"
            placeholder="Selecionar data de aplicação"
            optional
          />

          <MobileDatePickerField
            label="Próxima Dose (opcional)"
            value={nextDoseDate}
            onChange={setNextDoseDate}
            mode="date"
            placeholder="Selecionar próxima dose"
            optional
          />

          <View style={{ flexDirection: "row", gap: 8 }}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.label, { color: colors.textMuted }]}>Lote</Text>
              <TextInput
                value={lot}
                onChangeText={setLot}
                placeholder="Ex.: PNT-22"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
              />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.label, { color: colors.textMuted }]}>Fabricante</Text>
              <TextInput
                value={manufacturer}
                onChangeText={setManufacturer}
                placeholder="Ex.: Bio-Manguinhos"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
              />
            </View>
          </View>
          <Pressable onPress={handleSave} style={[styles.primaryBtn, { backgroundColor: colors.primary }]}>
            <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>
              {editingId ? "Salvar Alterações" : "Salvar Vacina"}
            </Text>
          </Pressable>
        </View>
      )}

      <Text style={[styles.section, { color: colors.warning }]}>
        PENDENTES / PRÓXIMAS ({pendingOrUpcoming.length})
      </Text>
      {pendingOrUpcoming.map((v) => (
        <View
          key={v.id}
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.cardBorder, borderLeftWidth: 4, borderLeftColor: colors.warning }
          ]}
        >
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontWeight: "700", color: colors.text }}>{v.name}</Text>
              <Text style={{ fontSize: 12, color: colors.textMuted }}>
                {v.dose} • Próxima: {formatDatePtBr(v.nextDoseDate)}
              </Text>
            </View>
            <View style={{ flexDirection: "row", gap: 6 }}>
              <Pressable onPress={() => startEdit(v)} style={{ padding: 5 }}>
                <Pencil size={16} color={colors.textMuted} />
              </Pressable>
              <Pressable
                onPress={async () => {
                  if (!user || !activeFamily) return;
                  await repository.deleteVaccine(activeFamily.id, v.id, user.uid);
                  await loadAll();
                }}
                style={{ padding: 5 }}
              >
                <Trash2 size={16} color={colors.danger} />
              </Pressable>
            </View>
          </View>
        </View>
      ))}

      <Text style={[styles.section, { color: colors.textMuted }]}>APLICADAS ({applied.length})</Text>
      {applied.map((v) => (
        <View
          key={v.id}
          style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
        >
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontWeight: "700", color: colors.text }}>{v.name}</Text>
              <Text style={{ fontSize: 12, color: colors.textMuted }}>
                {v.dose} • Aplicada: {formatDatePtBr(v.appliedDate)}
                {v.lot ? ` • Lote ${v.lot}` : ""}
              </Text>
            </View>
            <View style={{ flexDirection: "row", gap: 6 }}>
              <Pressable onPress={() => startEdit(v)} style={{ padding: 5 }}>
                <Pencil size={16} color={colors.textMuted} />
              </Pressable>
              <Pressable
                onPress={async () => {
                  if (!user || !activeFamily) return;
                  await repository.deleteVaccine(activeFamily.id, v.id, user.uid);
                  await loadAll();
                }}
                style={{ padding: 5 }}
              >
                <Trash2 size={16} color={colors.danger} />
              </Pressable>
            </View>
          </View>
        </View>
      ))}

      <Modal visible={importOpen} animationType="slide">
        <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.scroll}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: 32 }}>
            <Text style={{ fontSize: 17, fontWeight: "700", color: colors.text }}>
              Importar da Carteirinha
            </Text>
            <Pressable onPress={() => setImportOpen(false)}>
              <X size={22} color={colors.textMuted} />
            </Pressable>
          </View>

          <View style={{ flexDirection: "row", gap: 8 }}>
            <Pressable
              onPress={() => pickCardImage(true)}
              style={[styles.outlineBtn, { borderColor: colors.cardBorder, flex: 1 }]}
            >
              <Text style={{ color: colors.text, fontWeight: "600", fontSize: 12 }}>Tirar Foto</Text>
            </Pressable>
            <Pressable
              onPress={() => pickCardImage(false)}
              style={[styles.outlineBtn, { borderColor: colors.cardBorder, flex: 1 }]}
            >
              <Text style={{ color: colors.text, fontWeight: "600", fontSize: 12 }}>Galeria</Text>
            </Pressable>
          </View>

          {pickedFile && (
            <Text style={{ fontSize: 12, color: colors.primaryText }}>Selecionado: {pickedFile.name}</Text>
          )}

          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Switch value={consent} onValueChange={setConsent} />
            <Text style={{ flex: 1, fontSize: 11, color: colors.text }}>
              Confirmo o envio da imagem para leitura assistida (Gemini API) para revisão antes de salvar.
            </Text>
          </View>

          <Pressable
            onPress={runExtraction}
            disabled={extracting || !pickedFile}
            style={[styles.primaryBtn, { backgroundColor: colors.primary, opacity: extracting || !pickedFile ? 0.5 : 1 }]}
          >
            <Sparkles size={15} color="#FFFFFF" />
            <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>
              {extracting ? "Lendo..." : "Ler Vacinas com IA"}
            </Text>
          </Pressable>

          {importMsg && <Text style={{ fontSize: 12, color: colors.warning }}>{importMsg}</Text>}

          {extracted.map((row, idx) => (
            <View key={idx} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              <TextInput
                value={row.name}
                onChangeText={(v) =>
                  setExtracted((prev) => prev.map((r, i) => (i === idx ? { ...r, name: v } : r)))
                }
                placeholder="Vacina"
                style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
              />
              <TextInput
                value={row.dose}
                onChangeText={(v) =>
                  setExtracted((prev) => prev.map((r, i) => (i === idx ? { ...r, dose: v } : r)))
                }
                placeholder="Dose"
                style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
              />
            </View>
          ))}

          {extracted.length > 0 && (
            <Pressable onPress={saveExtracted} style={[styles.primaryBtn, { backgroundColor: colors.primary }]}>
              <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>
                Confirmar e Importar ({extracted.length})
              </Text>
            </Pressable>
          )}
        </ScrollView>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 14, gap: 12 },
  label: { fontSize: 12, fontWeight: "700" },
  section: { fontSize: 11, fontWeight: "800", marginTop: 4 },
  card: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 8 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14 },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 12,
    paddingVertical: 11
  },
  outlineBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 11
  }
});
