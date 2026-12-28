import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import {
  Activity,
  Building2,
  Calendar,
  ChevronRight,
  Shield,
  Stethoscope,
  Syringe,
  UserRound,
  Users,
  UsersRound
} from "lucide-react-native";
import { HeaderBar } from "@/components/HeaderBar";
import { useMobileApp } from "@/lib/mobile-context";

const MORE_ITEMS = [
  { title: "Carteira de Vacinação", subtitle: "Pendentes, aplicadas e foto da carteirinha", icon: Syringe, path: "/more/vaccines" },
  { title: "Consultas e Terapias", subtitle: "Agenda, recorrência e Google Calendar", icon: Calendar, path: "/more/appointments" },
  { title: "Perfis de Saúde (Pessoas)", subtitle: "Cadastrar ou editar seus dados e familiares", icon: UserRound, path: "/more/profile" },
  { title: "Especialistas", subtitle: "Médicos, terapeutas e odontologia", icon: Stethoscope, path: "/more/specialists" },
  { title: "Cirurgias e Internações", subtitle: "Eventos críticos e resumos de alta", icon: Activity, path: "/more/surgeries" },
  { title: "Histórico Familiar", subtitle: "Antecedentes por parentesco e cópia", icon: UsersRound, path: "/more/family-history" },
  { title: "Laboratórios e Clínicas", subtitle: "Padronização para cruzamento de exames", icon: Building2, path: "/more/labs" },
  { title: "Compartilhamento e Núcleos", subtitle: "Membros, permissões, convites e mover perfil", icon: Users, path: "/more/family" },
  { title: "Privacidade e LGPD", subtitle: "Backup JSON, trilha de auditoria e exclusão", icon: Shield, path: "/more/privacy" }
] as const;

export default function MoreScreen() {
  const router = useRouter();
  const { colors } = useMobileApp();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <HeaderBar />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.title, { color: colors.text }]}>Mais Módulos</Text>
        {MORE_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <Pressable
              key={item.path}
              onPress={() => router.push(item.path as never)}
              style={[styles.row, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
            >
              <View style={[styles.iconBox, { backgroundColor: colors.primarySoft }]}>
                <Icon size={18} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: "700", color: colors.text }}>{item.title}</Text>
                <Text style={{ fontSize: 12, color: colors.textMuted }}>{item.subtitle}</Text>
              </View>
              <ChevronRight size={18} color={colors.textMuted} />
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 14, paddingBottom: 32, gap: 10 },
  title: { fontSize: 20, fontWeight: "800", marginBottom: 4 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderRadius: 16,
    padding: 13
  },
  iconBox: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" }
});
