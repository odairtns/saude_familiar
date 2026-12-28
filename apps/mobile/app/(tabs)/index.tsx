import React, { useCallback, useEffect, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import {
  AlertTriangle,
  Calendar,
  Droplets,
  FileHeart,
  Pill,
  Syringe,
  TrendingUp,
  UserRound,
  UsersRound
} from "lucide-react-native";
import {
  formatAgeLabel,
  formatDatePtBr,
  groupVaccines,
  type Appointment,
  type ExamResult,
  type FamilyHistoryItem,
  type Medication,
  type Vaccine
} from "@saude-familiar/core";
import { HeaderBar } from "@/components/HeaderBar";
import { QuickActionFab } from "@/components/QuickActionFab";
import { useMobileApp } from "@/lib/mobile-context";

export default function DashboardScreen() {
  const router = useRouter();
  const { colors, repository, activeFamily, activeProfile, triggerSync } = useMobileApp();

  const [medications, setMedications] = useState<Medication[]>([]);
  const [vaccines, setVaccines] = useState<Vaccine[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [examResults, setExamResults] = useState<ExamResult[]>([]);
  const [familyHistory, setFamilyHistory] = useState<FamilyHistoryItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = useCallback(async () => {
    if (!activeFamily || !activeProfile) return;
    const [meds, vacs, appts, results, fh] = await Promise.all([
      repository.listMedications(activeFamily.id, activeProfile.id),
      repository.listVaccines(activeFamily.id, activeProfile.id),
      repository.listAppointments(activeFamily.id, activeProfile.id),
      repository.listExamResults(activeFamily.id, activeProfile.id),
      repository.listFamilyHistory(activeFamily.id, activeProfile.id)
    ]);
    setMedications(meds);
    setVaccines(vacs);
    setAppointments(appts);
    setExamResults(results);
    setFamilyHistory(fh);
  }, [activeFamily, activeProfile, repository]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  async function onRefresh() {
    setRefreshing(true);
    await triggerSync();
    await loadDashboard();
    setRefreshing(false);
  }

  const activeMeds = medications.filter((m) => m.isActive);
  const { pendingOrUpcoming } = groupVaccines(vaccines);
  const outOfRange = examResults.filter((r) => r.isOutOfRange).slice(-3).reverse();
  const upcomingAppts = appointments
    .filter((a) => a.status === "scheduled")
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .slice(0, 3);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <HeaderBar />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {!activeProfile ? (
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              Vamos começar! Cadastre o primeiro perfil de saúde
            </Text>
            <Text style={{ fontSize: 12, color: colors.textMuted }}>
              Você pode organizar só o seu histórico ou incluir filhos, pais idosos e familiares.
            </Text>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 4 }}>
              <Pressable
                onPress={() => router.push("/more/profile?preset=self" as never)}
                style={[styles.primaryBtn, { backgroundColor: colors.primary, flex: 1 }]}
              >
                <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 12 }}>
                  Meu perfil
                </Text>
              </Pressable>
              <Pressable
                onPress={() => router.push("/more/profile?preset=dependent" as never)}
                style={[styles.outlineBtn, { borderColor: colors.cardBorder, flex: 1 }]}
              >
                <Text style={{ color: colors.text, fontWeight: "700", fontSize: 12 }}>
                  Familiar / Dependente
                </Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <>
            {/* Card Fixo de Resumo Clínico — Modo Consulta Rápida (FR-006) */}
            <View
              style={[
                styles.card,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.cardBorder,
                  borderLeftWidth: 4,
                  borderLeftColor: colors.primary
                }
              ]}
            >
              <Text style={{ fontSize: 11, fontWeight: "700", color: colors.primaryText }}>
                MODO CONSULTA RÁPIDA • {activeProfile.relationship.toUpperCase()}
              </Text>
              <Text style={[styles.heroName, { color: colors.text }]}>
                {activeProfile.name}{" "}
                <Text style={{ fontSize: 14, fontWeight: "400", color: colors.textMuted }}>
                  • {formatAgeLabel(activeProfile.birthDate)}
                </Text>
              </Text>

              <View style={styles.pillWrap}>
                <View
                  style={[
                    styles.pill,
                    { backgroundColor: colors.bg, borderColor: colors.cardBorder, borderWidth: 1 }
                  ]}
                >
                  <Droplets size={13} color={colors.danger} />
                  <Text style={{ fontSize: 12, fontWeight: "700", color: colors.text }}>
                    Tipo: {activeProfile.bloodType}
                  </Text>
                </View>

                {activeProfile.allergies.map((al) => (
                  <View key={al} style={[styles.pill, { backgroundColor: colors.danger }]}>
                    <AlertTriangle size={13} color="#FFFFFF" />
                    <Text style={{ fontSize: 12, fontWeight: "700", color: "#FFFFFF" }}>
                      Alergia: {al}
                    </Text>
                  </View>
                ))}
              </View>

              {activeProfile.chronicConditions.length > 0 && (
                <View style={styles.pillWrap}>
                  {activeProfile.chronicConditions.map((cond) => (
                    <View
                      key={cond}
                      style={[styles.pill, { backgroundColor: colors.primarySoft }]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: "600", color: colors.primaryText }}>
                        {cond}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              <View style={{ flexDirection: "row", gap: 8, marginTop: 4 }}>
                {activeProfile.profileType === "child" && (
                  <Pressable
                    onPress={() => router.push("/more/vaccines" as never)}
                    style={[styles.outlineBtn, { borderColor: colors.cardBorder, paddingHorizontal: 10 }]}
                  >
                    <Syringe size={15} color={colors.primary} />
                    <Text style={{ color: colors.text, fontSize: 12, fontWeight: "600" }}>
                      Vacinas
                    </Text>
                  </Pressable>
                )}
                <Pressable
                  onPress={() => router.push("/more/profile" as never)}
                  style={[styles.outlineBtn, { borderColor: colors.cardBorder, flex: 1 }]}
                >
                  <UserRound size={15} color={colors.text} />
                  <Text style={{ color: colors.text, fontSize: 12, fontWeight: "600" }}>
                    Ficha Completa
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => router.push("/(tabs)/dossier" as never)}
                  style={[styles.primaryBtn, { backgroundColor: colors.primary, flex: 1 }]}
                >
                  <FileHeart size={15} color="#FFFFFF" />
                  <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "700" }}>
                    Resumo PDF
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* Medicações Ativas */}
            <Pressable
              onPress={() => router.push("/(tabs)/medications" as never)}
              style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
            >
              <View style={styles.sectionHeader}>
                <View style={styles.sectionTitleRow}>
                  <Pill size={16} color={colors.primary} />
                  <Text style={[styles.cardTitle, { color: colors.text }]}>Medicações Ativas</Text>
                </View>
                <Text style={{ fontSize: 12, fontWeight: "700", color: colors.primaryText }}>
                  {activeMeds.length}
                </Text>
              </View>
              {activeMeds.length === 0 ? (
                <Text style={{ fontSize: 12, color: colors.textMuted }}>
                  Nenhuma medicação em uso atual.
                </Text>
              ) : (
                activeMeds.slice(0, 3).map((m) => (
                  <View key={m.id} style={[styles.itemBox, { backgroundColor: colors.bg }]}>
                    <Text style={{ fontSize: 13, fontWeight: "700", color: colors.text }}>
                      {m.name}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.textMuted }}>
                      {m.dosage} • {m.frequency}
                      {m.reason ? ` • ${m.reason}` : ""}
                    </Text>
                  </View>
                ))
              )}
            </Pressable>

            {/* Vacinas Pendentes + Biomarcadores Fora da Faixa */}
            <View style={{ flexDirection: "row", gap: 10 }}>
              <Pressable
                onPress={() => router.push("/more/vaccines" as never)}
                style={[
                  styles.card,
                  { flex: 1, backgroundColor: colors.card, borderColor: colors.cardBorder }
                ]}
              >
                <View style={styles.sectionTitleRow}>
                  <Syringe size={16} color={colors.warning} />
                  <Text style={{ fontSize: 13, fontWeight: "700", color: colors.text }}>Vacinas</Text>
                </View>
                <Text
                  style={{
                    fontSize: 22,
                    fontWeight: "800",
                    color: pendingOrUpcoming.length > 0 ? colors.warning : colors.success
                  }}
                >
                  {pendingOrUpcoming.length}
                </Text>
                <Text style={{ fontSize: 11, color: colors.textMuted }}>pendente(s)/próxima(s)</Text>
              </Pressable>

              <Pressable
                onPress={() => router.push("/(tabs)/exams" as never)}
                style={[
                  styles.card,
                  { flex: 1, backgroundColor: colors.card, borderColor: colors.cardBorder }
                ]}
              >
                <View style={styles.sectionTitleRow}>
                  <TrendingUp size={16} color={outOfRange.length > 0 ? colors.danger : colors.success} />
                  <Text style={{ fontSize: 13, fontWeight: "700", color: colors.text }}>
                    Exames Alterados
                  </Text>
                </View>
                <Text
                  style={{
                    fontSize: 22,
                    fontWeight: "800",
                    color: outOfRange.length > 0 ? colors.danger : colors.success
                  }}
                >
                  {outOfRange.length}
                </Text>
                <Text style={{ fontSize: 11, color: colors.textMuted }}>biomarcador(es)</Text>
              </Pressable>
            </View>

            {/* Próximas Consultas */}
            <Pressable
              onPress={() => router.push("/more/appointments" as never)}
              style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
            >
              <View style={styles.sectionHeader}>
                <View style={styles.sectionTitleRow}>
                  <Calendar size={16} color={colors.primary} />
                  <Text style={[styles.cardTitle, { color: colors.text }]}>Próximas Consultas</Text>
                </View>
                <Text style={{ fontSize: 12, color: colors.primaryText }}>Ver agenda</Text>
              </View>
              {upcomingAppts.length === 0 ? (
                <Text style={{ fontSize: 12, color: colors.textMuted }}>
                  Nenhuma consulta agendada.
                </Text>
              ) : (
                upcomingAppts.map((a) => (
                  <View key={a.id} style={[styles.itemBox, { backgroundColor: colors.bg }]}>
                    <Text style={{ fontSize: 13, fontWeight: "700", color: colors.text }}>
                      {a.reason}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.textMuted }}>
                      {formatDatePtBr(a.startsAt)} • {a.professionalName || "Especialista"}
                    </Text>
                  </View>
                ))
              )}
            </Pressable>

            {/* Resumo Compacto de Histórico Familiar */}
            <Pressable
              onPress={() => router.push("/more/family-history" as never)}
              style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
            >
              <View style={styles.sectionHeader}>
                <View style={styles.sectionTitleRow}>
                  <UsersRound size={16} color={colors.primary} />
                  <Text style={[styles.cardTitle, { color: colors.text }]}>Histórico Familiar</Text>
                </View>
                <Text style={{ fontSize: 12, color: colors.primaryText }}>
                  {familyHistory.length} registro(s)
                </Text>
              </View>
              {familyHistory.length === 0 ? (
                <Text style={{ fontSize: 12, color: colors.textMuted }}>
                  Nenhum antecedente hereditário registrado.
                </Text>
              ) : (
                <View style={styles.pillWrap}>
                  {familyHistory.slice(0, 5).map((item) => (
                    <View
                      key={item.id}
                      style={[
                        styles.pill,
                        { backgroundColor: colors.bg, borderColor: colors.cardBorder, borderWidth: 1 }
                      ]}
                    >
                      <Text style={{ fontSize: 11, color: colors.text }}>
                        {item.conditionLabel} ({item.kinshipDegree})
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </Pressable>
          </>
        )}
      </ScrollView>

      {/* Botão Flutuante (+) exclusivo do Dashboard (FR-005) */}
      <QuickActionFab />
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 14, paddingBottom: 124, gap: 12 },
  card: { borderWidth: 1, borderRadius: 18, padding: 14, gap: 8 },
  cardTitle: { fontSize: 14, fontWeight: "700" },
  heroName: { fontSize: 20, fontWeight: "800" },
  pillWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999
  },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  itemBox: { borderRadius: 12, padding: 10, gap: 2 },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12
  },
  outlineBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1
  }
});
