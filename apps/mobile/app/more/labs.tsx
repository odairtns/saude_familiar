import React, { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Plus, Trash2 } from "lucide-react-native";
import { DEFAULT_LABS, type Lab } from "@saude-familiar/core";
import { useMobileApp } from "@/lib/mobile-context";

export default function LabsScreen() {
  const { user, colors, repository, activeFamily } = useMobileApp();
  const [labs, setLabs] = useState<Lab[]>([]);
  const [name, setName] = useState("");

  const loadLabs = useCallback(async () => {
    if (!activeFamily) return;
    setLabs(await repository.listLabs(activeFamily.id));
  }, [activeFamily, repository]);

  useEffect(() => {
    void loadLabs();
  }, [loadLabs]);

  async function handleAdd() {
    if (!user || !activeFamily || !name.trim()) return;
    await repository.saveLab(activeFamily.id, { name: name.trim(), type: "lab", notes: "" }, user.uid);
    setName("");
    await loadLabs();
  }

  async function handleSeed() {
    if (!user || !activeFamily) return;
    const existing = new Set(labs.map((l) => l.name.toLowerCase()));
    for (const def of DEFAULT_LABS) {
      if (!existing.has(def.name.toLowerCase())) {
        await repository.saveLab(activeFamily.id, { name: def.name, type: def.type, notes: "" }, user.uid);
      }
    }
    await loadLabs();
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.scroll}>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Nome do laboratório ou clínica"
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { flex: 1, backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
        />
        <Pressable onPress={handleAdd} style={[styles.primaryBtn, { backgroundColor: colors.primary, paddingHorizontal: 14 }]}>
          <Plus size={18} color="#FFFFFF" />
        </Pressable>
      </View>

      <Pressable onPress={handleSeed} style={[styles.outlineBtn, { borderColor: colors.cardBorder }]}>
        <Text style={{ color: colors.text, fontWeight: "600", fontSize: 12 }}>
          Carregar Sugestões Comuns (Fleury, Delboni, Sabin...)
        </Text>
      </Pressable>

      {labs.map((lab) => (
        <View
          key={lab.id}
          style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }]}
        >
          <Text style={{ fontSize: 14, fontWeight: "600", color: colors.text }}>{lab.name}</Text>
          <Pressable
            onPress={async () => {
              if (!user || !activeFamily) return;
              await repository.deleteLab(activeFamily.id, lab.id, user.uid);
              await loadLabs();
            }}
          >
            <Trash2 size={16} color={colors.danger} />
          </Pressable>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 14, paddingBottom: 40, gap: 12 },
  card: { borderWidth: 1, borderRadius: 14, padding: 14 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14 },
  primaryBtn: { alignItems: "center", justifyContent: "center", borderRadius: 12 },
  outlineBtn: { alignItems: "center", borderWidth: 1, borderRadius: 12, paddingVertical: 10 }
});
