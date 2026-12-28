import React, { useCallback, useEffect, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Pencil,
  Plus,
  Trash2,
  X
} from "lucide-react-native";
import { formatDatePtBr, formatDateTimePtBr, type Medication } from "@saude-familiar/core";
import { MobileProfessionalSelect } from "@/components/EntitySelectors";
import { HeaderBar } from "@/components/HeaderBar";
import { MobileDatePickerField } from "@/components/MobileDatePickerField";
import { useMobileApp } from "@/lib/mobile-context";

export default function MedicationsScreen() {
  const params = useLocalSearchParams<{ novo?: string }>();
  const router = useRouter();
  const { user, colors, repository, activeFamily, activeProfile, canEdit, triggerSync } = useMobileApp();

  const [meds, setMeds] = useState<Medication[]>([]);
  const [tab, setTab] = useState<"active" | "history">("active");
  const [showForm, setShowForm] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState("");
  const [dosage, setDosage] = useState("");
  const [frequency, setFrequency] = useState("");
  const [reason, setReason] = useState("");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [isActive, setIsActive] = useState(true);
  const [professionalId, setProfessionalId] = useState<string | undefined>();
  const [professionalName, setProfessionalName] = useState<string | undefined>();
  const [sideEffects, setSideEffects] = useState("");

  const loadAll = useCallback(async () => {
    if (!activeFamily || !activeProfile) return;
    setMeds(await repository.listMedications(activeFamily.id, activeProfile.id));
  }, [activeFamily, activeProfile, repository]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  // Fecha o formulário ao trocar de perfil para evitar edição acidental do perfil anterior
  useEffect(() => {
    setShowForm(false);
    setEditingId(undefined);
  }, [activeProfile?.id]);

  useEffect(() => {
    if (params.novo === "1") {
      resetForm();
      setShowForm(true);
      router.setParams({ novo: undefined });
    }
  }, [params.novo, router]);

  function resetForm() {
    setEditingId(undefined);
    setName("");
    setDosage("");
    setFrequency("");
    setReason("");
    setStartDate(new Date().toISOString().slice(0, 10));
    setIsActive(true);
    setProfessionalId(undefined);
    setProfessionalName(undefined);
    setSideEffects("");
  }

  function startEdit(med: Medication) {
    setEditingId(med.id);
    setName(med.name);
    setDosage(med.dosage);
    setFrequency(med.frequency);
    setReason(med.reason || "");
    setStartDate(med.startDate);
    setIsActive(med.isActive);
    setProfessionalId(med.professionalId);
    setProfessionalName(med.professionalName);
    setSideEffects(med.sideEffects || "");
    setShowForm(true);
  }

  async function handleSave() {
    if (!user || !activeFamily || !activeProfile || !name.trim() || !dosage.trim()) return;
    await repository.saveMedication(
      activeFamily.id,
      {
        id: editingId,
        profileId: activeProfile.id,
        professionalId,
        professionalName,
        name: name.trim(),
        dosage: dosage.trim(),
        frequency: frequency.trim() || "Conforme prescrição",
        reason: reason.trim() || undefined,
        startDate,
        endDate: "",
        isActive,
        sideEffects: sideEffects.trim(),
        notes: ""
      },
      user.uid
    );
    resetForm();
    setShowForm(false);
    await loadAll();
  }

  const visible = tab === "active" ? meds.filter((m) => m.isActive) : meds;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <HeaderBar />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await triggerSync();
              await loadAll();
              setRefreshing(false);
            }}
          />
        }
      >
        <View style={styles.titleRow}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1 }}>
            <Text style={[styles.title, { color: colors.text }]}>Medicações</Text>
            {activeProfile && (
              <View style={{ backgroundColor: colors.primarySoft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 }}>
                <Text style={{ fontSize: 11, fontWeight: "700", color: colors.primaryText }}>
                  Para: {activeProfile.name}
                </Text>
              </View>
            )}
          </View>
          {canEdit && (
            <Pressable
              onPress={() => {
                if (showForm && !editingId) {
                  setShowForm(false);
                } else {
                  resetForm();
                  setShowForm(true);
                }
              }}
              style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
            >
              <Plus size={15} color="#FFFFFF" />
              <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "700" }}>Nova</Text>
            </Pressable>
          )}
        </View>

        {activeProfile && activeProfile.allergies.length > 0 && (
          <View style={[styles.reactionBox, { backgroundColor: colors.dangerSoft }]}>
            <AlertTriangle size={15} color={colors.danger} />
            <Text style={{ flex: 1, fontSize: 12, fontWeight: "700", color: colors.danger }}>
              Alergias de {activeProfile.name}: {activeProfile.allergies.join(", ")}
            </Text>
          </View>
        )}

        {showForm && (
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ fontSize: 15, fontWeight: "700", color: colors.text }}>
                {editingId ? "Editar Medicação" : "Cadastrar Medicação"}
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
              <Text style={[styles.label, { color: colors.textMuted }]}>Nome do medicamento *</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder={
                  activeProfile?.profileType === "child"
                    ? "Ex.: Dipirona Gotas / Amoxicilina"
                    : "Ex.: Levotiroxina Sódica / Losartana"
                }
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
              />
            </View>

            <View style={{ flexDirection: "row", gap: 8 }}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.label, { color: colors.textMuted }]}>Dosagem *</Text>
                <TextInput
                  value={dosage}
                  onChangeText={setDosage}
                  placeholder={activeProfile?.profileType === "child" ? "Ex.: 10 gotas" : "Ex.: 25 mcg"}
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
                />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.label, { color: colors.textMuted }]}>Frequência *</Text>
                <TextInput
                  value={frequency}
                  onChangeText={setFrequency}
                  placeholder={activeProfile?.profileType === "child" ? "Ex.: 6/6h se febre" : "Ex.: 1x ao dia"}
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
                />
              </View>
            </View>

            <MobileDatePickerField
              label="Data de Início"
              value={startDate}
              onChange={setStartDate}
              mode="date"
            />

            <View style={{ gap: 4 }}>
              <Text style={[styles.label, { color: colors.textMuted }]}>
                Motivo / Indicação (discreto, opcional)
              </Text>
              <TextInput
                value={reason}
                onChangeText={setReason}
                placeholder="Ex.: Controle de tireoide"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
              />
            </View>

            <MobileProfessionalSelect
              label="Médico Prescritor"
              valueId={professionalId}
              onChange={(p) => {
                setProfessionalId(p.id);
                setProfessionalName(p.name);
              }}
            />

            <View style={{ gap: 4 }}>
              <Text style={[styles.label, { color: colors.textMuted }]}>
                Reações Adversas (opcional)
              </Text>
              <TextInput
                value={sideEffects}
                onChangeText={setSideEffects}
                multiline
                placeholder="Descreva se houve alguma reação"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { minHeight: 58, backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
              />
            </View>

            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Switch value={isActive} onValueChange={setIsActive} />
                <Text style={{ fontSize: 12, color: colors.text }}>Em uso atual</Text>
              </View>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Pressable
                  onPress={() => {
                    resetForm();
                    setShowForm(false);
                  }}
                  style={[styles.outlineBtn, { borderColor: colors.cardBorder }]}
                >
                  <Text style={{ color: colors.text, fontSize: 12, fontWeight: "600" }}>Cancelar</Text>
                </Pressable>
                <Pressable onPress={handleSave} style={[styles.primaryBtn, { backgroundColor: colors.primary }]}>
                  <Text style={{ color: "#FFFFFF", fontSize: 13, fontWeight: "700" }}>Salvar</Text>
                </Pressable>
              </View>
            </View>
          </View>
        )}

        <View style={{ flexDirection: "row", gap: 8 }}>
          <Pressable
            onPress={() => setTab("active")}
            style={[
              styles.tabBtn,
              { backgroundColor: tab === "active" ? colors.primary : colors.card, borderColor: colors.cardBorder }
            ]}
          >
            <Text style={{ fontSize: 12, fontWeight: "700", color: tab === "active" ? "#FFFFFF" : colors.text }}>
              Em Uso ({meds.filter((m) => m.isActive).length})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setTab("history")}
            style={[
              styles.tabBtn,
              { backgroundColor: tab === "history" ? colors.primary : colors.card, borderColor: colors.cardBorder }
            ]}
          >
            <Text style={{ fontSize: 12, fontWeight: "700", color: tab === "history" ? "#FFFFFF" : colors.text }}>
              Histórico ({meds.length})
            </Text>
          </Pressable>
        </View>

        {visible.map((med) => (
          <View
            key={med.id}
            style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: "700", color: colors.text }}>{med.name}</Text>
                <Text style={{ fontSize: 12, color: colors.textMuted }}>
                  {med.dosage} • {med.frequency} • {formatDatePtBr(med.startDate)}
                </Text>
                {(med.reason || med.professionalName) ? (
                  <Text style={{ fontSize: 12, color: colors.textMuted }}>
                    {med.reason ? `Motivo: ${med.reason}` : ""}
                    {med.reason && med.professionalName ? " • " : ""}
                    {med.professionalName ? `Prescritor: ${med.professionalName}` : ""}
                  </Text>
                ) : null}
                {med.lastDoseTakenAt ? (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 }}>
                    <Clock size={12} color={colors.primary} />
                    <Text style={{ fontSize: 11, fontWeight: "600", color: colors.primaryText }}>
                      Última dose: {formatDateTimePtBr(med.lastDoseTakenAt)} por{" "}
                      {med.lastDoseRecordedBy || "Responsável"}
                    </Text>
                  </View>
                ) : null}
              </View>
              {canEdit && (
                <View style={{ flexDirection: "row", gap: 6 }}>
                  <Pressable onPress={() => startEdit(med)} style={{ padding: 5 }}>
                    <Pencil size={16} color={colors.textMuted} />
                  </Pressable>
                  <Pressable
                    onPress={async () => {
                      if (!user || !activeFamily) return;
                      await repository.saveMedication(
                        activeFamily.id,
                        { ...med, isActive: !med.isActive },
                        user.uid
                      );
                      await loadAll();
                    }}
                    style={{ padding: 5 }}
                  >
                    <CheckCircle2 size={16} color={colors.primary} />
                  </Pressable>
                  <Pressable
                    onPress={async () => {
                      if (!user || !activeFamily) return;
                      await repository.deleteMedication(activeFamily.id, med.id, user.uid);
                      await loadAll();
                    }}
                    style={{ padding: 5 }}
                  >
                    <Trash2 size={16} color={colors.danger} />
                  </Pressable>
                </View>
              )}
            </View>

            {canEdit && med.isActive && (
              <Pressable
                onPress={async () => {
                  if (!user || !activeFamily) return;
                  await repository.recordMedicationDose(
                    activeFamily.id,
                    med.id,
                    user.uid,
                    user.displayName
                  );
                  await loadAll();
                }}
                style={[styles.primaryBtn, { backgroundColor: colors.primary, alignSelf: "flex-start" }]}
              >
                <Clock size={14} color="#FFFFFF" />
                <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "700" }}>
                  Registrar dose tomada
                </Text>
              </Pressable>
            )}

            {med.sideEffects ? (
              <View style={[styles.reactionBox, { backgroundColor: colors.warningSoft }]}>
                <AlertCircle size={15} color={colors.warning} />
                <Text style={{ flex: 1, fontSize: 12, color: colors.warning }}>
                  Reações Adversas: {med.sideEffects}
                </Text>
              </View>
            ) : null}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 14, paddingBottom: 40, gap: 12 },
  titleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 20, fontWeight: "800" },
  label: { fontSize: 12, fontWeight: "700" },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10
  },
  outlineBtn: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10
  },
  tabBtn: {
    flex: 1,
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 9
  },
  card: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 10 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14 },
  reactionBox: { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 10, padding: 9 }
});
