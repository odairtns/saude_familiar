import React, { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Copy, Pencil, Plus, Trash2 } from "lucide-react-native";
import {
  FAMILY_HISTORY_CONDITIONS,
  KINSHIP_DEGREES,
  groupFamilyHistoryByKinship,
  type FamilyHistoryItem
} from "@saude-familiar/core";
import { useMobileApp } from "@/lib/mobile-context";

export default function FamilyHistoryScreen() {
  const { user, colors, repository, activeFamily, profiles, activeProfile } = useMobileApp();
  const [items, setItems] = useState<FamilyHistoryItem[]>([]);
  const [showForm, setShowForm] = useState(false);

  const [editingId, setEditingId] = useState<string | undefined>();
  const [conditionCode, setConditionCode] = useState<string>("DIABETES");
  const [customCondition, setCustomCondition] = useState("");
  const [kinshipDegree, setKinshipDegree] = useState<string>("Mãe");
  const [customKinship, setCustomKinship] = useState("");
  const [notes, setNotes] = useState("");

  const loadAll = useCallback(async () => {
    if (!activeFamily || !activeProfile) return;
    setItems(await repository.listFamilyHistory(activeFamily.id, activeProfile.id));
  }, [activeFamily, activeProfile, repository]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const otherProfiles = profiles.filter((p) => p.id !== activeProfile?.id);

  function resetForm() {
    setEditingId(undefined);
    setConditionCode("DIABETES");
    setCustomCondition("");
    setKinshipDegree("Mãe");
    setCustomKinship("");
    setNotes("");
  }

  function startEdit(item: FamilyHistoryItem) {
    setEditingId(item.id);
    setConditionCode(item.conditionCode);
    setCustomCondition(item.conditionCode === "OUTRA" ? item.conditionLabel : "");
    if ((KINSHIP_DEGREES as readonly string[]).includes(item.kinshipDegree)) {
      setKinshipDegree(item.kinshipDegree);
      setCustomKinship("");
    } else {
      setKinshipDegree("Outro");
      setCustomKinship(item.kinshipDegree);
    }
    setNotes(item.notes || "");
    setShowForm(true);
  }

  async function handleSave() {
    if (!user || !activeFamily || !activeProfile) return;
    const found = FAMILY_HISTORY_CONDITIONS.find((c) => c.code === conditionCode);
    const label =
      conditionCode === "OUTRA" && customCondition.trim()
        ? customCondition.trim()
        : (found?.label ?? "Outra");
    const finalKinship =
      kinshipDegree === "Outro" && customKinship.trim() ? customKinship.trim() : kinshipDegree;

    await repository.saveFamilyHistory(
      activeFamily.id,
      {
        id: editingId,
        profileId: activeProfile.id,
        conditionCode,
        conditionLabel: label,
        kinshipDegree: finalKinship,
        notes: notes.trim()
      },
      user.uid
    );
    resetForm();
    setShowForm(false);
    await loadAll();
  }

  const grouped = groupFamilyHistoryByKinship(items);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.scroll}>
      <Pressable
        onPress={() => {
          resetForm();
          setShowForm((v) => !v);
        }}
        style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
      >
        <Plus size={16} color="#FFFFFF" />
        <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>Novo Antecedente</Text>
      </Pressable>

      {otherProfiles.length > 0 && (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <Text style={{ fontSize: 12, fontWeight: "700", color: colors.textMuted }}>
            Copiar histórico familiar de outro perfil:
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {otherProfiles.map((p) => (
              <Pressable
                key={p.id}
                onPress={async () => {
                  if (!user || !activeFamily || !activeProfile) return;
                  const copied = await repository.copyFamilyHistory(
                    activeFamily.id,
                    p.id,
                    activeProfile.id,
                    user.uid
                  );
                  Alert.alert(
                    "Cópia concluída",
                    `${copied.length} antecedente(s) copiado(s) de ${p.name}.`
                  );
                  await loadAll();
                }}
                style={[styles.chip, { backgroundColor: colors.primarySoft, borderColor: colors.cardBorder }]}
              >
                <Copy size={12} color={colors.primary} />
                <Text style={{ fontSize: 12, fontWeight: "600", color: colors.primaryText }}>
                  {p.name}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {showForm && (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <Text style={{ fontSize: 12, fontWeight: "700", color: colors.textMuted }}>Condição</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {FAMILY_HISTORY_CONDITIONS.map((c) => (
              <Pressable
                key={c.code}
                onPress={() => setConditionCode(c.code)}
                style={[
                  styles.chip,
                  { backgroundColor: conditionCode === c.code ? colors.primary : colors.bg, borderColor: colors.cardBorder }
                ]}
              >
                <Text style={{ color: conditionCode === c.code ? "#FFFFFF" : colors.text, fontSize: 11 }}>
                  {c.label}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
          {conditionCode === "OUTRA" && (
            <TextInput
              value={customCondition}
              onChangeText={setCustomCondition}
              placeholder="Informe a condição *"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
            />
          )}

          <Text style={{ fontSize: 12, fontWeight: "700", color: colors.textMuted }}>Grau de Parentesco</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {KINSHIP_DEGREES.map((k) => (
              <Pressable
                key={k}
                onPress={() => setKinshipDegree(k)}
                style={[
                  styles.chip,
                  { backgroundColor: kinshipDegree === k ? colors.primary : colors.bg, borderColor: colors.cardBorder }
                ]}
              >
                <Text style={{ color: kinshipDegree === k ? "#FFFFFF" : colors.text, fontSize: 11 }}>{k}</Text>
              </Pressable>
            ))}
          </ScrollView>
          {kinshipDegree === "Outro" && (
            <TextInput
              value={customKinship}
              onChangeText={setCustomKinship}
              placeholder="Informe o grau de parentesco *"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
            />
          )}

          <TextInput
            value={notes}
            onChangeText={setNotes}
            multiline
            placeholder="Observações"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { minHeight: 56, backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
          />
          <Pressable onPress={handleSave} style={[styles.primaryBtn, { backgroundColor: colors.primary }]}>
            <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>
              {editingId ? "Salvar Alterações" : "Salvar Antecedente"}
            </Text>
          </Pressable>
        </View>
      )}

      {Object.entries(grouped).map(([kinship, list]) => (
        <View key={kinship} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <Text style={{ fontSize: 11, fontWeight: "800", color: colors.primaryText }}>
            {kinship.toUpperCase()}
          </Text>
          {list.map((item) => (
            <View
              key={item.id}
              style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: "700", color: colors.text }}>
                  {item.conditionLabel}
                </Text>
                {item.notes ? (
                  <Text style={{ fontSize: 12, color: colors.textMuted }}>{item.notes}</Text>
                ) : null}
              </View>
              <View style={{ flexDirection: "row", gap: 6 }}>
                <Pressable onPress={() => startEdit(item)} style={{ padding: 5 }}>
                  <Pencil size={15} color={colors.textMuted} />
                </Pressable>
                <Pressable
                  onPress={async () => {
                    if (!user || !activeFamily) return;
                    await repository.deleteFamilyHistory(activeFamily.id, item.id, user.uid);
                    await loadAll();
                  }}
                  style={{ padding: 5 }}
                >
                  <Trash2 size={15} color={colors.danger} />
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 14, paddingBottom: 40, gap: 12 },
  card: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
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
