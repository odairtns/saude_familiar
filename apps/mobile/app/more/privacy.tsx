import React, { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { Download, Shield, Trash2, UserX } from "lucide-react-native";
import {
  NON_DIAGNOSTIC_DISCLAIMER,
  formatAuditLogEntry,
  type AuditLog
} from "@saude-familiar/core";
import { useMobileApp } from "@/lib/mobile-context";

export default function PrivacyScreen() {
  const router = useRouter();
  const {
    user,
    colors,
    repository,
    activeFamily,
    profiles,
    activeProfile,
    refreshData,
    deleteAccount
  } = useMobileApp();
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [confirmName, setConfirmName] = useState("");
  const [confirmAccountWord, setConfirmAccountWord] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);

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

  async function handleExportFullFamilyJson() {
    if (!user || !activeFamily || profiles.length === 0) return;
    const bundles = await Promise.all(
      profiles.map((p) => repository.exportProfileBundle(activeFamily.id, p.id, user.uid))
    );
    const payload = {
      schemaVersion: "1.0.0",
      exportedAt: new Date().toISOString(),
      disclaimer: NON_DIAGNOSTIC_DISCLAIMER,
      family: { id: activeFamily.id, name: activeFamily.name },
      profilesCount: bundles.length,
      profiles: bundles
    };
    const file = new File(Paths.cache, `saude-familiar-backup-completo-${activeFamily.id}.json`);
    file.write(JSON.stringify(payload, null, 2));
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(file.uri, { mimeType: "application/json" });
    } else {
      Alert.alert("Exportado", `Backup completo salvo em ${file.uri}`);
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

  async function handleDeleteAccount() {
    if (confirmAccountWord.trim().toUpperCase() !== "EXCLUIR") return;
    setDeletingAccount(true);
    try {
      await deleteAccount("EXCLUIR");
      router.replace("/login");
    } catch (err) {
      Alert.alert("Erro", err instanceof Error ? err.message : "Não foi possível excluir a conta.");
    } finally {
      setDeletingAccount(false);
    }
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
              Cópia de Segurança e Portabilidade (JSON)
            </Text>
            <Pressable
              onPress={handleExportJson}
              style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
            >
              <Download size={16} color="#FFFFFF" />
              <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>
                Baixar Cópia de {activeProfile.name}
              </Text>
            </Pressable>
            {profiles.length > 1 && (
              <Pressable
                onPress={handleExportFullFamilyJson}
                style={[styles.outlineBtn, { borderColor: colors.cardBorder }]}
              >
                <Download size={16} color={colors.primary} />
                <Text style={{ color: colors.text, fontWeight: "700" }}>
                  Backup Completo do Núcleo ({profiles.length} perfis)
                </Text>
              </Pressable>
            )}
          </View>

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.danger }]}>
            <Text style={{ fontSize: 14, fontWeight: "700", color: colors.danger }}>
              Apagar Perfil Permanentemente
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
              style={[
                styles.input,
                { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }
              ]}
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
              <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>Excluir Perfil Definitivamente</Text>
            </Pressable>
          </View>
        </>
      )}

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <Text style={{ fontSize: 14, fontWeight: "700", color: colors.text }}>
          Registro de Atividades — Trilha de Auditoria ({auditLogs.length})
        </Text>
        {auditLogs.slice(0, 25).map((log) => {
          const entry = formatAuditLogEntry(log, activeFamily.members);
          return (
            <View
              key={log.id}
              style={{
                borderBottomWidth: 1,
                borderBottomColor: colors.cardBorder,
                paddingVertical: 6,
                gap: 2
              }}
            >
              <Text style={{ fontSize: 12, color: colors.text }}>
                <Text style={{ fontWeight: "700", color: colors.primaryText }}>
                  {entry.actorLabel}
                </Text>{" "}
                — {entry.description}
              </Text>
              <Text style={{ fontSize: 11, color: colors.textMuted }}>{entry.dateTimeLabel}</Text>
            </View>
          );
        })}
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.danger }]}>
        <Text style={{ fontSize: 14, fontWeight: "700", color: colors.danger }}>
          Exclusão Completa da Conta
        </Text>
        <Text style={{ fontSize: 12, color: colors.textMuted }}>
          Encerra definitivamente sua conta e remove núcleos exclusivos. Digite EXCLUIR para confirmar:
        </Text>
        <TextInput
          value={confirmAccountWord}
          onChangeText={setConfirmAccountWord}
          placeholder="Digite EXCLUIR"
          placeholderTextColor={colors.textMuted}
          style={[
            styles.input,
            { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }
          ]}
        />
        <Pressable
          disabled={deletingAccount || confirmAccountWord.trim().toUpperCase() !== "EXCLUIR"}
          onPress={handleDeleteAccount}
          style={[
            styles.primaryBtn,
            {
              backgroundColor: colors.danger,
              opacity:
                deletingAccount || confirmAccountWord.trim().toUpperCase() !== "EXCLUIR" ? 0.45 : 1
            }
          ]}
        >
          <UserX size={15} color="#FFFFFF" />
          <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>
            {deletingAccount ? "Encerrando conta..." : "Excluir Minha Conta"}
          </Text>
        </Pressable>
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
  },
  outlineBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 11
  }
});
