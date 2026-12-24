import React, { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { Download, Shield, Trash2 } from "lucide-react-native";
import { NON_DIAGNOSTIC_DISCLAIMER, formatDatePtBr, type AuditLog } from "@saude-familiar/core";
import { useMobileApp } from "@/lib/mobile-context";

export default function PrivacyScreen() {
  const { user, colors, repository, activeFamily, activeProfile, refreshData } = useMobileApp();
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [confirmName, setConfirmName] = useState("");

  const loadLogs = useCallback(async () => {
    if (!activeFamily) return;
    setAuditLogs(await repository.listAuditLogs(activeFamily.id));
  }, [activeFamily, repository]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  if (!user || !activeFamily) return null;
  const isAdmin = activeFamily.members[user.uid]?.role === "admin";

  async function handleExportJson() {
    if (!user || !activeFamily || !activeProfile) return;
    const bundle = await repository.exportProfileBundle(
      activeFamily.id,
      activeProfile.id,
      user.uid
    );
    const file = new File(Paths.cache, `saude-familiar-${activeProfile.id}.json`);
    file.write(JSON.stringify(bundle, null, 2));
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(file.uri, { mimeType: "application/json" });
    } else {
      Alert.alert("Exportado", `Arquivo salvo em ${file.uri}`);
    }
    await loadLogs();
  }

  async function handleDeleteProfile() {
    if (!user || !activeFamily || !activeProfile) return;
    if (confirmName.trim() !== activeProfile.name.trim()) return;
    await repository.deleteProfileCascade(activeFamily.id, activeProfile.id, user.uid);
    setConfirmName("");
    await refreshData();
    await loadLogs();
    Alert.alert("Excluído", "Perfil e registros vinculados removidos definitivamente.");
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.scroll}>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Shield size={18} color={colors.primary} />
          <Text style={{ fontSize: 15, fontWeight: "700", color: colors.text }}>
            Privacidade e LGPD
          </Text>
        </View>
        <Text style={{ fontSize: 12, color: colors.textMuted }}>{NON_DIAGNOSTIC_DISCLAIMER}</Text>
      </View>

      {activeProfile && (
        <>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <Text style={{ fontSize: 14, fontWeight: "700", color: colors.text }}>
              Portabilidade de Dados (JSON)
            </Text>
            <Pressable
              onPress={handleExportJson}
              style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
            >
              <Download size={16} color="#FFFFFF" />
              <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>
                Exportar Dados de {activeProfile.name}
              </Text>
            </Pressable>
          </View>

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.danger }]}>
            <Text style={{ fontSize: 14, fontWeight: "700", color: colors.danger }}>
              Exclusão Definitiva em Cascata
            </Text>
            <Text style={{ fontSize: 12, color: colors.textMuted }}>
              Digite "{activeProfile.name}" para confirmar a exclusão permanente deste perfil e de
              todos os seus registros:
            </Text>
            <TextInput
              value={confirmName}
              onChangeText={setConfirmName}
              placeholder={activeProfile.name}
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
            />
            <Pressable
              disabled={!isAdmin || confirmName.trim() !== activeProfile.name.trim()}
              onPress={handleDeleteProfile}
              style={[
                styles.primaryBtn,
                {
                  backgroundColor: colors.danger,
                  opacity: !isAdmin || confirmName.trim() !== activeProfile.name.trim() ? 0.45 : 1
                }
              ]}
            >
              <Trash2 size={15} color="#FFFFFF" />
              <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>Excluir Definitivamente</Text>
            </Pressable>
          </View>
        </>
      )}

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <Text style={{ fontSize: 14, fontWeight: "700", color: colors.text }}>
          Trilha de Auditoria ({auditLogs.length})
        </Text>
        {auditLogs.slice(0, 15).map((log) => (
          <Text key={log.id} style={{ fontSize: 11, color: colors.textMuted }}>
            {formatDatePtBr(log.createdAt)} • {log.action.toUpperCase()} {log.entity}
          </Text>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 14, paddingBottom: 40, gap: 12 },
  card: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 10 },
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
