import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Calendar, FileText, Pill, Plus, Syringe, X } from "lucide-react-native";
import { useMobileApp } from "@/lib/mobile-context";

/**
 * Botão Flutuante (+) exclusivo da tela Início (Dashboard) — FR-005.
 */
export function QuickActionFab() {
  const router = useRouter();
  const { colors, canEdit } = useMobileApp();
  const [open, setOpen] = useState(false);

  if (!canEdit) return null;

  const actions = [
    { label: "Novo Exame (PDF/Manual)", icon: FileText, path: "/(tabs)/exams?novo=1" },
    { label: "Nova Consulta", icon: Calendar, path: "/more/appointments?novo=1" },
    { label: "Nova Medicação", icon: Pill, path: "/(tabs)/medications?novo=1" },
    { label: "Nova Vacina", icon: Syringe, path: "/more/vaccines?novo=1" }
  ];

  return (
    <View style={styles.container} pointerEvents="box-none">
      {open && (
        <View
          style={[styles.menu, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
        >
          <Text style={[styles.menuTitle, { color: colors.textMuted }]}>AÇÕES RÁPIDAS</Text>
          {actions.map((item) => {
            const Icon = item.icon;
            return (
              <Pressable
                key={item.path}
                onPress={() => {
                  setOpen(false);
                  router.push(item.path as never);
                }}
                style={styles.menuItem}
              >
                <Icon size={16} color={colors.primary} />
                <Text style={{ color: colors.text, fontSize: 13, fontWeight: "600" }}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      <Pressable
        onPress={() => setOpen((v) => !v)}
        style={[styles.fab, { backgroundColor: colors.primary }]}
        accessibilityLabel="Ações rápidas"
      >
        {open ? <X size={24} color="#FFFFFF" /> : <Plus size={24} color="#FFFFFF" />}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { position: "absolute", right: 16, bottom: 16, alignItems: "flex-end", gap: 8 },
  menu: {
    width: 230,
    borderWidth: 1,
    borderRadius: 18,
    padding: 10,
    gap: 4,
    elevation: 6
  },
  menuTitle: { fontSize: 10, fontWeight: "700", paddingHorizontal: 8, paddingVertical: 4 },
  menuItem: { flexDirection: "row", alignItems: "center", gap: 10, padding: 9, borderRadius: 10 },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    elevation: 6
  }
});
