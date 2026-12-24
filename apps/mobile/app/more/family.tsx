import React, { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Plus } from "lucide-react-native";
import type { FamilyInvite } from "@saude-familiar/core";
import { acceptInviteViaApi } from "@/lib/api-client";
import { useMobileApp } from "@/lib/mobile-context";

export default function FamilyScreen() {
  const { user, isDemo, colors, repository, families, activeFamily, selectFamily, refreshData, getIdToken } =
    useMobileApp();
  const [invites, setInvites] = useState<FamilyInvite[]>([]);
  const [newFamName, setNewFamName] = useState("");
  const [joinFamilyId, setJoinFamilyId] = useState("");
  const [joinCode, setJoinCode] = useState("");

  const loadInvites = useCallback(async () => {
    if (!activeFamily) return;
    setInvites(await repository.listInvites(activeFamily.id));
  }, [activeFamily, repository]);

  useEffect(() => {
    void loadInvites();
  }, [loadInvites]);

  if (!user || !activeFamily) return null;
  const isAdmin = activeFamily.members[user.uid]?.role === "admin";

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.scroll}>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <Text style={{ fontSize: 14, fontWeight: "700", color: colors.text }}>Seus Núcleos</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {families.map((fam) => (
            <Pressable
              key={fam.id}
              onPress={() => selectFamily(fam.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: fam.id === activeFamily.id ? colors.primary : colors.bg,
                  borderColor: colors.cardBorder
                }
              ]}
            >
              <Text style={{ color: fam.id === activeFamily.id ? "#FFFFFF" : colors.text, fontSize: 12, fontWeight: "600" }}>
                {fam.name}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={{ flexDirection: "row", gap: 8 }}>
          <TextInput
            value={newFamName}
            onChangeText={setNewFamName}
            placeholder="Novo núcleo familiar..."
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { flex: 1, backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
          />
          <Pressable
            onPress={async () => {
              if (!newFamName.trim()) return;
              await repository.createFamily({
                name: newFamName.trim(),
                createdBy: user.uid,
                displayName: user.displayName,
                email: user.email
              });
              setNewFamName("");
              await refreshData();
            }}
            style={[styles.primaryBtn, { backgroundColor: colors.primary, paddingHorizontal: 14 }]}
          >
            <Plus size={18} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <Text style={{ fontSize: 14, fontWeight: "700", color: colors.text }}>
          Membros ({Object.keys(activeFamily.members).length})
        </Text>
        {Object.entries(activeFamily.members).map(([uid, m]) => (
          <View key={uid} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 4 }}>
            <View>
              <Text style={{ fontSize: 13, fontWeight: "600", color: colors.text }}>{m.displayName}</Text>
              <Text style={{ fontSize: 11, color: colors.textMuted }}>{m.email}</Text>
            </View>
            <Text style={{ fontSize: 12, fontWeight: "700", color: colors.primaryText }}>{m.role}</Text>
          </View>
        ))}

        {isAdmin && (
          <Pressable
            onPress={async () => {
              const inv = await repository.createInvite(
                activeFamily.id,
                activeFamily.name,
                "editor",
                user.uid
              );
              Alert.alert("Convite gerado", `Núcleo: ${inv.familyId}\nCódigo: ${inv.code}`);
              await loadInvites();
            }}
            style={[styles.primaryBtn, { backgroundColor: colors.primary, paddingVertical: 11 }]}
          >
            <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>Gerar Código de Convite (Editor)</Text>
          </Pressable>
        )}

        {invites.map((inv) => (
          <Text key={inv.code} style={{ fontSize: 12, color: colors.textMuted }}>
            Código: <Text style={{ fontWeight: "700", color: colors.text }}>{inv.code}</Text> ({inv.role})
          </Text>
        ))}
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <Text style={{ fontSize: 14, fontWeight: "700", color: colors.text }}>Aceitar Convite</Text>
        <TextInput
          value={joinFamilyId}
          onChangeText={setJoinFamilyId}
          placeholder="ID do Núcleo Familiar"
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
        />
        <TextInput
          value={joinCode}
          onChangeText={setJoinCode}
          autoCapitalize="characters"
          placeholder="Código do Convite"
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
        />
        <Pressable
          onPress={async () => {
            if (isDemo) {
              Alert.alert("Modo Demo", "Convites entre contas reais funcionam com Firebase configurado.");
              return;
            }
            try {
              const token = await getIdToken();
              if (!token) throw new Error("Sessão expirada.");
              const res = await acceptInviteViaApi({
                familyId: joinFamilyId.trim(),
                code: joinCode.trim(),
                idToken: token
              });
              Alert.alert("Sucesso", `Você entrou em "${res.familyName}" como ${res.role}.`);
              setJoinFamilyId("");
              setJoinCode("");
              await refreshData();
            } catch (err) {
              Alert.alert("Erro", err instanceof Error ? err.message : "Convite inválido.");
            }
          }}
          style={[styles.primaryBtn, { backgroundColor: colors.primary, paddingVertical: 11 }]}
        >
          <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>Entrar no Núcleo</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 14, paddingBottom: 40, gap: 12 },
  card: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 10 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14 },
  primaryBtn: { alignItems: "center", justifyContent: "center", borderRadius: 12 }
});
