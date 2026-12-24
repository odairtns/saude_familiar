import React, { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Pencil, Plus, Trash2, X } from "lucide-react-native";
import { formatDatePtBr, type SurgeryHospitalization } from "@saude-familiar/core";
import { MobileProfessionalSelect } from "@/components/EntitySelectors";
import { MobileDatePickerField } from "@/components/MobileDatePickerField";
import { useMobileApp } from "@/lib/mobile-context";

export default function SurgeriesScreen() {
  const insets = useSafeAreaInsets();
  const { user, colors, repository, activeFamily, activeProfile, canEdit } = useMobileApp();
  const [items, setItems] = useState<SurgeryHospitalization[]>([]);
  const [showForm, setShowForm] = useState(false);

  const [editingId, setEditingId] = useState<string | undefined>();
  const [type, setType] = useState<"surgery" | "hospitalization">("surgery");
  const [title, setTitle] = useState("");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [hospital, setHospital] = useState("");
  const [professionalId, setProfessionalId] = useState<string | undefined>();
  const [professionalName, setProfessionalName] = useState<string | undefined>();
  const [reason, setReason] = useState("");
  const [complications, setComplications] = useState("");
  const [summary, setSummary] = useState("");

  const loadAll = useCallback(async () => {
    if (!activeFamily || !activeProfile) return;
    setItems(await repository.listSurgeriesHospitalizations(activeFamily.id, activeProfile.id));
  }, [activeFamily, activeProfile, repository]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  function resetForm() {
    setEditingId(undefined);
    setType("surgery");
    setTitle("");
    setStartDate(new Date().toISOString().slice(0, 10));
    setHospital("");
    setProfessionalId(undefined);
    setProfessionalName(undefined);
    setReason("");
    setComplications("");
    setSummary("");
  }

  function startEdit(rec: SurgeryHospitalization) {
    setEditingId(rec.id);
    setType(rec.type);
    setTitle(rec.title);
    setStartDate(rec.startDate);
    setHospital(rec.hospital);
    setProfessionalId(rec.professionalId);
    setProfessionalName(rec.professionalName);
    setReason(rec.reason);
    setComplications(rec.complications || "");
    setSummary(rec.summary || "");
    setShowForm(true);
  }

  async function handleSave() {
    if (!user || !activeFamily || !activeProfile || !title.trim() || !hospital.trim()) return;
    await repository.saveSurgeryHospitalization(
      activeFamily.id,
      {
        id: editingId,
        profileId: activeProfile.id,
        professionalId,
        professionalName,
        type,
        title: title.trim(),
        startDate,
        endDate: "",
        hospital: hospital.trim(),
        reason: reason.trim() || title.trim(),
        complications: complications.trim(),
        summary: summary.trim(),
        notes: ""
      },
      user.uid
    );
    resetForm();
    setShowForm(false);
    await loadAll();
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={[styles.scroll, { paddingBottom: Math.max(insets.bottom, 20) + 24 }]}
    >
      {canEdit && (
        <Pressable
          onPress={() => {
            resetForm();
            setShowForm((v) => !v);
          }}
          style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
        >
          <Plus size={16} color="#FFFFFF" />
          <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>Novo Registro</Text>
        </Pressable>
      )}

      {showForm && (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ fontSize: 15, fontWeight: "700", color: colors.text }}>
              {editingId ? "Editar Registro" : "Novo Registro"}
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

          <Text style={[styles.label, { color: colors.textMuted }]}>Tipo</Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {(
              [
                ["surgery", "Cirurgia"],
                ["hospitalization", "Internação"]
              ] as const
            ).map(([val, lbl]) => (
              <Pressable
                key={val}
                onPress={() => setType(val)}
                style={[
                  styles.chip,
                  { backgroundColor: type === val ? colors.primary : colors.bg, borderColor: colors.cardBorder }
                ]}
              >
                <Text style={{ color: type === val ? "#FFFFFF" : colors.text, fontSize: 12 }}>{lbl}</Text>
              </Pressable>
            ))}
          </View>

          <View style={{ gap: 4 }}>
            <Text style={[styles.label, { color: colors.textMuted }]}>Título *</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Ex.: Adenoidectomia"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
            />
          </View>

          <MobileDatePickerField
            label="Data *"
            value={startDate}
            onChange={setStartDate}
            mode="date"
          />

          <View style={{ gap: 4 }}>
            <Text style={[styles.label, { color: colors.textMuted }]}>Hospital / Clínica *</Text>
            <TextInput
              value={hospital}
              onChangeText={setHospital}
              placeholder="Nome do hospital ou clínica"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
            />
          </View>

          <MobileProfessionalSelect
            label="Médico / Cirurgião Responsável"
            valueId={professionalId}
            onChange={(p) => {
              setProfessionalId(p.id);
              setProfessionalName(p.name);
            }}
          />

          <View style={{ gap: 4 }}>
            <Text style={[styles.label, { color: colors.textMuted }]}>Motivo / Diagnóstico</Text>
            <TextInput
              value={reason}
              onChangeText={setReason}
              placeholder="Motivo do procedimento ou internação"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
            />
          </View>

          <View style={{ gap: 4 }}>
            <Text style={[styles.label, { color: colors.textMuted }]}>Complicações (se houver)</Text>
            <TextInput
              value={complications}
              onChangeText={setComplications}
              multiline
              placeholder="Descreva eventuais intercorrências"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { minHeight: 72, backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
            />
          </View>

          <View style={{ gap: 4 }}>
            <Text style={[styles.label, { color: colors.textMuted }]}>Resumo de Alta / Evolução</Text>
            <TextInput
              value={summary}
              onChangeText={setSummary}
              multiline
              placeholder="Orientações de alta e evolução"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { minHeight: 72, backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
            />
          </View>

          <Pressable onPress={handleSave} style={[styles.primaryBtn, { backgroundColor: colors.primary }]}>
            <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>
              {editingId ? "Salvar Alterações" : "Salvar Registro"}
            </Text>
          </Pressable>
        </View>
      )}

      {items.map((rec) => (
        <View key={rec.id} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 11, fontWeight: "700", color: colors.primaryText }}>
                {rec.type === "surgery" ? "Cirurgia" : "Internação"} • {formatDatePtBr(rec.startDate)}
              </Text>
              <Text style={{ fontSize: 15, fontWeight: "700", color: colors.text }}>{rec.title}</Text>
              <Text style={{ fontSize: 12, color: colors.textMuted }}>
                {rec.hospital} {rec.professionalName ? `• ${rec.professionalName}` : ""}
              </Text>
            </View>
            <View style={{ flexDirection: "row", gap: 6 }}>
              <Pressable onPress={() => startEdit(rec)} style={{ padding: 5 }}>
                <Pencil size={16} color={colors.textMuted} />
              </Pressable>
              <Pressable
                onPress={async () => {
                  if (!user || !activeFamily) return;
                  await repository.deleteSurgeryHospitalization(activeFamily.id, rec.id, user.uid);
                  await loadAll();
                }}
                style={{ padding: 5 }}
              >
                <Trash2 size={16} color={colors.danger} />
              </Pressable>
            </View>
          </View>
          {rec.summary ? <Text style={{ fontSize: 12, color: colors.text }}>{rec.summary}</Text> : null}
          {rec.complications ? (
            <Text style={{ fontSize: 12, color: colors.warning }}>Complicações: {rec.complications}</Text>
          ) : null}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 14, gap: 12 },
  label: { fontSize: 12, fontWeight: "700" },
  card: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 10 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14 },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 12,
    paddingVertical: 11
  }
});
