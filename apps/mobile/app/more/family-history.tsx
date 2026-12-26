import React, { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Copy, Pencil, Plus, Trash2, X } from "lucide-react-native";
import {
  FAMILY_HISTORY_CONDITIONS,
  FAMILY_LINEAGES,
  KINSHIP_DEGREES,
  getFamilyLineageShortLabel,
  groupFamilyHistoryByKinship,
  inferFamilyLineage,
  resolveFamilyLineage,
  type FamilyHistoryItem,
  type FamilyLineage
} from "@saude-familiar/core";
import { useMobileApp } from "@/lib/mobile-context";

export default function FamilyHistoryScreen() {
  const insets = useSafeAreaInsets();
  const { user, colors, repository, activeFamily, profiles, activeProfile, canEdit } =
    useMobileApp();
  const [items, setItems] = useState<FamilyHistoryItem[]>([]);
  const [lineageFilter, setLineageFilter] = useState<"all" | FamilyLineage>("all");
  const [showForm, setShowForm] = useState(false);

  const [editingId, setEditingId] = useState<string | undefined>();
  const [conditionCode, setConditionCode] = useState<string>("DIABETES");
  const [customCondition, setCustomCondition] = useState("");
  const [kinshipDegree, setKinshipDegree] = useState<string>("Mãe");
  const [customKinship, setCustomKinship] = useState("");
  const [lineage, setLineage] = useState<FamilyLineage>("maternal");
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
    setLineage("maternal");
    setNotes("");
  }

  function handleKinshipChange(nextKinship: string) {
    setKinshipDegree(nextKinship);
    if (nextKinship !== "Outro") {
      setLineage(inferFamilyLineage(nextKinship));
    }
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
    setLineage(resolveFamilyLineage(item));
    setNotes(item.notes || "");
    setShowForm(true);
  }

  async function handleSave() {
    if (!canEdit || !user || !activeFamily || !activeProfile) return;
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
        lineage,
        notes: notes.trim()
      },
      user.uid
    );
    resetForm();
    setShowForm(false);
    await loadAll();
  }

  const filteredItems = items.filter(
    (item) => lineageFilter === "all" || resolveFamilyLineage(item) === lineageFilter
  );
  const grouped = groupFamilyHistoryByKinship(filteredItems);

  const countByLineage = {
    all: items.length,
    maternal: items.filter((i) => resolveFamilyLineage(i) === "maternal").length,
    paternal: items.filter((i) => resolveFamilyLineage(i) === "paternal").length,
    direct: items.filter((i) => resolveFamilyLineage(i) === "direct").length
  };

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
          <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>Novo Antecedente</Text>
        </Pressable>
      )}

      {canEdit && otherProfiles.length > 0 && (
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
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ fontSize: 15, fontWeight: "700", color: colors.text }}>
              {editingId ? "Editar Antecedente" : "Novo Antecedente"}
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

          <Text style={[styles.label, { color: colors.textMuted }]}>Condição *</Text>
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
            <View style={{ gap: 4 }}>
              <Text style={[styles.label, { color: colors.textMuted }]}>Nome da condição *</Text>
              <TextInput
                value={customCondition}
                onChangeText={setCustomCondition}
                placeholder="Informe a condição *"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
              />
            </View>
          )}

          <Text style={[styles.label, { color: colors.textMuted }]}>Grau de Parentesco *</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {KINSHIP_DEGREES.map((k) => (
              <Pressable
                key={k}
                onPress={() => handleKinshipChange(k)}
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
            <View style={{ gap: 4 }}>
              <Text style={[styles.label, { color: colors.textMuted }]}>
                Especifique o parentesco *
              </Text>
              <TextInput
                value={customKinship}
                onChangeText={setCustomKinship}
                placeholder="Ex.: Bisavô, Primo, Tia-avó"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
              />
            </View>
          )}

          <Text style={[styles.label, { color: colors.textMuted }]}>Ramo da Família *</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {FAMILY_LINEAGES.map((l) => (
              <Pressable
                key={l.value}
                onPress={() => setLineage(l.value)}
                style={[
                  styles.chip,
                  { backgroundColor: lineage === l.value ? colors.primary : colors.bg, borderColor: colors.cardBorder }
                ]}
              >
                <Text style={{ color: lineage === l.value ? "#FFFFFF" : colors.text, fontSize: 11, fontWeight: "600" }}>
                  {l.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={{ gap: 4 }}>
            <Text style={[styles.label, { color: colors.textMuted }]}>Observações</Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              multiline
              placeholder="Detalhes relevantes informados pela família"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { minHeight: 56, backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
            />
          </View>

          <Pressable onPress={handleSave} style={[styles.primaryBtn, { backgroundColor: colors.primary }]}>
            <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>
              {editingId ? "Salvar Alterações" : "Salvar Antecedente"}
            </Text>
          </Pressable>
        </View>
      )}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {(
          [
            ["all", `Todos (${countByLineage.all})`],
            ["maternal", `Lado Materno (${countByLineage.maternal})`],
            ["paternal", `Lado Paterno (${countByLineage.paternal})`],
            ["direct", `Direto / Outros (${countByLineage.direct})`]
          ] as const
        ).map(([val, lbl]) => (
          <Pressable
            key={val}
            onPress={() => setLineageFilter(val)}
            style={[
              styles.chip,
              {
                backgroundColor: lineageFilter === val ? colors.primary : colors.card,
                borderColor: colors.cardBorder
              }
            ]}
          >
            <Text
              style={{
                color: lineageFilter === val ? "#FFFFFF" : colors.text,
                fontSize: 12,
                fontWeight: "600"
              }}
            >
              {lbl}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {Object.entries(grouped).map(([kinship, list]) => {
        const groupLineage = resolveFamilyLineage(list[0]);
        return (
          <View key={kinship} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
              <Text style={{ fontSize: 11, fontWeight: "800", color: colors.primaryText, flex: 1 }}>
                {kinship.toUpperCase()}
              </Text>
              <View style={[styles.lineageBadge, { backgroundColor: colors.primarySoft }]}>
                <Text style={{ fontSize: 10, fontWeight: "700", color: colors.primaryText }}>
                  {getFamilyLineageShortLabel(groupLineage)}
                </Text>
              </View>
            </View>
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
                {canEdit && (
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
                )}
              </View>
            ))}
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 14, gap: 12 },
  label: { fontSize: 12, fontWeight: "700" },
  card: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 10 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  lineageBadge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3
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
