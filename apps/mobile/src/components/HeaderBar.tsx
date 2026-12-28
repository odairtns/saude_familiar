import React, { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  CheckCircle2,
  CloudOff,
  LogOut,
  Moon,
  RefreshCw,
  Sparkles,
  Sun,
  X
} from "lucide-react-native";
import { useMobileApp } from "@/lib/mobile-context";
import { formatLastSyncedLabel, getSyncStatusLabel } from "@/lib/sync-store";

const AVATAR_COLORS = ["#0d9488", "#4f46e5", "#d97706", "#e11d48", "#059669", "#7c3aed"];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function HeaderBar() {
  const insets = useSafeAreaInsets();
  const {
    colors,
    theme,
    toggleTheme,
    activeFamily,
    activeRole,
    profiles,
    activeProfile,
    selectProfile,
    syncState,
    triggerSync,
    logout
  } = useMobileApp();

  const [syncModalOpen, setSyncModalOpen] = useState(false);

  const badgeStyle = (() => {
    switch (syncState.status) {
      case "synced":
        return { bg: colors.successSoft, fg: colors.success, Icon: CheckCircle2 };
      case "syncing":
        return { bg: colors.primarySoft, fg: colors.primaryText, Icon: RefreshCw };
      case "offline":
        return { bg: colors.warningSoft, fg: colors.warning, Icon: CloudOff };
      case "demo":
        return { bg: colors.warningSoft, fg: colors.warning, Icon: Sparkles };
    }
  })();

  const BadgeIcon = badgeStyle.Icon;

  const headerTitle =
    profiles.length === 1 &&
    profiles[0].profileType === "adult" &&
    profiles[0].relationship === "Titular (Eu)" &&
    Object.keys(activeFamily?.members ?? {}).length <= 1
      ? `Meu Histórico — ${profiles[0].name.split(" ")[0]}`
      : activeFamily?.name || "Saúde Familiar";

  return (
    <View
      style={[
        styles.wrapper,
        {
          paddingTop: Math.max(insets.top, 10),
          backgroundColor: colors.card,
          borderBottomColor: colors.cardBorder
        }
      ]}
    >
      <View style={styles.topRow}>
        <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Text style={[styles.familyLabel, { color: colors.primaryText }]} numberOfLines={1}>
            {headerTitle}
          </Text>
          {activeRole === "viewer" && (
            <View style={[styles.syncBadge, { backgroundColor: colors.warningSoft }]}>
              <Text style={[styles.syncBadgeText, { color: colors.warning }]}>Leitura</Text>
            </View>
          )}
        </View>

        <View style={styles.actionsRow}>
          {/* Selo clicável de status de sincronização (FR-002a) */}
          <Pressable
            onPress={() => setSyncModalOpen(true)}
            style={[styles.syncBadge, { backgroundColor: badgeStyle.bg }]}
          >
            <BadgeIcon size={13} color={badgeStyle.fg} />
            <Text style={[styles.syncBadgeText, { color: badgeStyle.fg }]}>
              {getSyncStatusLabel(syncState.status, syncState.pendingWritesCount)}
            </Text>
          </Pressable>

          <Pressable
            onPress={toggleTheme}
            style={[styles.iconBtn, { borderColor: colors.cardBorder }]}
            accessibilityLabel={theme === "light" ? "Mudar para tema escuro" : "Mudar para tema claro"}
          >
            {theme === "light" ? (
              <Moon size={14} color={colors.textMuted} />
            ) : (
              <Sun size={14} color={colors.textMuted} />
            )}
            <Text style={{ fontSize: 11, fontWeight: "600", color: colors.text }}>
              {theme === "light" ? "Escuro" : "Claro"}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => void logout()}
            style={[styles.iconBtn, { borderColor: colors.cardBorder }]}
            accessibilityLabel="Sair da conta"
          >
            <LogOut size={14} color={colors.textMuted} />
            <Text style={{ fontSize: 11, fontWeight: "600", color: colors.text }}>Sair</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.profilesRow}
      >
        {profiles.map((profile, idx) => {
          const selected = profile.id === activeProfile?.id;
          const avatarBg = selected ? "rgba(255,255,255,0.22)" : AVATAR_COLORS[idx % AVATAR_COLORS.length];
          return (
            <Pressable
              key={profile.id}
              onPress={() => selectProfile(profile.id)}
              style={[
                styles.profileChip,
                {
                  backgroundColor: selected ? colors.primary : colors.bg,
                  borderColor: selected ? colors.primary : colors.cardBorder
                }
              ]}
            >
              <View style={[styles.avatarDot, { backgroundColor: avatarBg }]}>
                <Text style={styles.avatarText}>{getInitials(profile.name)}</Text>
              </View>
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "600",
                  color: selected ? "#FFFFFF" : colors.text
                }}
              >
                {profile.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Painel de Detalhes de Sincronização (FR-002a) */}
      <Modal visible={syncModalOpen} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.card, borderColor: colors.cardBorder }
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Status de Sincronização
              </Text>
              <Pressable onPress={() => setSyncModalOpen(false)}>
                <X size={20} color={colors.textMuted} />
              </Pressable>
            </View>

            <View style={styles.infoRow}>
              <Text style={{ fontSize: 13, color: colors.textMuted }}>Estado atual:</Text>
              <Text style={{ fontSize: 13, fontWeight: "700", color: badgeStyle.fg }}>
                {getSyncStatusLabel(syncState.status, syncState.pendingWritesCount)}
              </Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={{ fontSize: 13, color: colors.textMuted }}>Última sincronização:</Text>
              <Text style={{ fontSize: 13, fontWeight: "600", color: colors.text }}>
                {formatLastSyncedLabel(syncState.lastSyncedAt)}
              </Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={{ fontSize: 13, color: colors.textMuted }}>Alterações pendentes:</Text>
              <Text style={{ fontSize: 13, fontWeight: "600", color: colors.text }}>
                {syncState.pendingWritesCount}
              </Text>
            </View>

            {syncState.lastError && (
              <Text style={{ fontSize: 12, color: colors.danger }}>{syncState.lastError}</Text>
            )}

            <Pressable
              onPress={async () => {
                await triggerSync();
                setSyncModalOpen(false);
              }}
              style={[styles.syncNowBtn, { backgroundColor: colors.primary }]}
            >
              <RefreshCw size={16} color="#FFFFFF" />
              <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 14 }}>
                Sincronizar agora
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { borderBottomWidth: 1, paddingHorizontal: 14, paddingBottom: 10, gap: 8 },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  familyLabel: { fontSize: 11, fontWeight: "700", textTransform: "uppercase", flex: 1 },
  actionsRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  syncBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999
  },
  syncBadgeText: { fontSize: 11, fontWeight: "700" },
  iconBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 5
  },
  avatarDot: {
    width: 20,
    height: 20,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center"
  },
  avatarText: { fontSize: 9, fontWeight: "800", color: "#FFFFFF" },
  profilesRow: { gap: 8, paddingVertical: 2 },
  profileChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    padding: 20
  },
  modalCard: { borderWidth: 1, borderRadius: 20, padding: 18, gap: 12 },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  modalTitle: { fontSize: 16, fontWeight: "700" },
  infoRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  syncNowBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 6
  }
});
