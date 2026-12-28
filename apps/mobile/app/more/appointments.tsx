import React, { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { File, Paths } from "expo-file-system";
import * as Linking from "expo-linking";
import * as Sharing from "expo-sharing";
import { useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CalendarPlus, Download, Pencil, Plus, Repeat, Trash2, X } from "lucide-react-native";
import {
  formatDatePtBr,
  generateId,
  generateRecurringAppointmentDates,
  type Appointment
} from "@saude-familiar/core";
import { MobileProfessionalSelect } from "@/components/EntitySelectors";
import { MobileDatePickerField } from "@/components/MobileDatePickerField";
import { useMobileApp } from "@/lib/mobile-context";

const STATUS_OPTIONS: Array<{ value: Appointment["status"]; label: string }> = [
  { value: "scheduled", label: "Agendada" },
  { value: "completed", label: "Realizada" },
  { value: "canceled", label: "Cancelada" }
];

function statusLabelPtBr(status: Appointment["status"]): string {
  return STATUS_OPTIONS.find((s) => s.value === status)?.label ?? status;
}

function formatIcsDate(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function buildGoogleCalendarLink(appt: Appointment, profileName: string): string {
  const start = new Date(appt.startsAt);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `Consulta (${profileName}): ${appt.reason}`,
    dates: `${formatIcsDate(start)}/${formatIcsDate(end)}`,
    location: appt.location || "",
    details: appt.conductSummary || ""
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function buildAppointmentIcs(appt: Appointment, profileName: string): string {
  const start = new Date(appt.startsAt);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Saude Familiar//Agenda//PT-BR",
    "BEGIN:VEVENT",
    `UID:${appt.id}@saudefamiliar.app`,
    `DTSTAMP:${formatIcsDate(new Date())}`,
    `DTSTART:${formatIcsDate(start)}`,
    `DTEND:${formatIcsDate(end)}`,
    `SUMMARY:${esc(`Consulta (${profileName}): ${appt.reason}`)}`,
    `LOCATION:${esc(appt.location || "")}`,
    `DESCRIPTION:${esc(
      [appt.professionalName ? `Profissional: ${appt.professionalName}` : "", appt.conductSummary]
        .filter(Boolean)
        .join(" | ")
    )}`,
    "END:VEVENT",
    "END:VCALENDAR"
  ].join("\r\n");
}

function formatDateTimeDisplay(iso: string): string {
  const dateStr = formatDatePtBr(iso);
  const timeMatch = iso.match(/[T ](\d{2}:\d{2})/);
  return timeMatch ? `${dateStr} às ${timeMatch[1]}` : dateStr;
}

export default function AppointmentsScreen() {
  const params = useLocalSearchParams<{ novo?: string }>();
  const insets = useSafeAreaInsets();
  const { user, colors, repository, activeFamily, activeProfile, canEdit } = useMobileApp();
  const [items, setItems] = useState<Appointment[]>([]);
  const [statusFilter, setStatusFilter] = useState<"all" | Appointment["status"]>("all");
  const [showForm, setShowForm] = useState(false);

  const [editingId, setEditingId] = useState<string | undefined>();
  const [startsAt, setStartsAt] = useState(new Date().toISOString().slice(0, 16));
  const [professionalId, setProfessionalId] = useState<string | undefined>();
  const [professionalName, setProfessionalName] = useState<string | undefined>();
  const [location, setLocation] = useState("");
  const [reason, setReason] = useState("");
  const [conductSummary, setConductSummary] = useState("");
  const [status, setStatus] = useState<Appointment["status"]>("scheduled");
  const [recurrencePattern, setRecurrencePattern] = useState<
    "none" | "weekly" | "biweekly" | "monthly"
  >("none");
  const [recurrenceCount, setRecurrenceCount] = useState("4");

  const loadAll = useCallback(async () => {
    if (!activeFamily || !activeProfile) return;
    setItems(await repository.listAppointments(activeFamily.id, activeProfile.id));
  }, [activeFamily, activeProfile, repository]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (params.novo === "1") setShowForm(true);
  }, [params.novo]);

  function resetForm() {
    setEditingId(undefined);
    setStartsAt(new Date().toISOString().slice(0, 16));
    setProfessionalId(undefined);
    setProfessionalName(undefined);
    setLocation("");
    setReason("");
    setConductSummary("");
    setStatus("scheduled");
    setRecurrencePattern("none");
    setRecurrenceCount("4");
  }

  function startEdit(a: Appointment) {
    setEditingId(a.id);
    setStartsAt(a.startsAt.slice(0, 16));
    setProfessionalId(a.professionalId);
    setProfessionalName(a.professionalName);
    setLocation(a.location || "");
    setReason(a.reason);
    setConductSummary(a.conductSummary || "");
    setStatus(a.status);
    setRecurrencePattern(a.recurrencePattern ?? "none");
    setRecurrenceCount("1");
    setShowForm(true);
  }

  async function handleSave() {
    if (!user || !activeFamily || !activeProfile || !reason.trim()) return;
    const countNum = Math.max(2, Math.min(24, Number(recurrenceCount) || 2));
    if (!editingId && recurrencePattern !== "none") {
      const groupId = generateId("rec");
      const dates = generateRecurringAppointmentDates(startsAt, recurrencePattern, countNum);
      for (const dt of dates) {
        await repository.saveAppointment(
          activeFamily.id,
          {
            profileId: activeProfile.id,
            professionalId,
            professionalName,
            startsAt: dt,
            location: location.trim(),
            reason: reason.trim(),
            conductSummary: conductSummary.trim(),
            status,
            recurrencePattern,
            recurrenceGroupId: groupId,
            notes: ""
          },
          user.uid
        );
      }
    } else {
      await repository.saveAppointment(
        activeFamily.id,
        {
          id: editingId,
          profileId: activeProfile.id,
          professionalId,
          professionalName,
          startsAt,
          location: location.trim(),
          reason: reason.trim(),
          conductSummary: conductSummary.trim(),
          status,
          recurrencePattern,
          notes: ""
        },
        user.uid
      );
    }
    resetForm();
    setShowForm(false);
    await loadAll();
  }

  async function handleExportIcs(appt: Appointment) {
    if (!activeProfile) return;
    try {
      const icsContent = buildAppointmentIcs(appt, activeProfile.name);
      const file = new File(Paths.cache, `consulta-${appt.id}.ics`);
      if (file.exists) file.delete();
      file.write(icsContent);
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, {
          mimeType: "text/calendar",
          UTI: "com.apple.ical.ics",
          dialogTitle: "Exportar consulta (.ics)"
        });
      } else {
        Alert.alert("Exportado", `Arquivo salvo em: ${file.uri}`);
      }
    } catch (err) {
      Alert.alert("Erro", err instanceof Error ? err.message : "Não foi possível exportar o .ics.");
    }
  }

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
          <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>Nova Consulta</Text>
        </Pressable>
      )}

      {showForm && (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ fontSize: 15, fontWeight: "700", color: colors.text }}>
              {editingId ? "Editar Consulta" : "Nova Consulta"}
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

          <MobileDatePickerField
            label="Data e Horário *"
            value={startsAt}
            onChange={setStartsAt}
            mode="datetime"
          />

          <View style={{ gap: 4 }}>
            <Text style={[styles.label, { color: colors.textMuted }]}>Status da Consulta</Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {STATUS_OPTIONS.map((opt) => (
                <Pressable
                  key={opt.value}
                  onPress={() => setStatus(opt.value)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: status === opt.value ? colors.primary : colors.bg,
                      borderColor: colors.cardBorder
                    }
                  ]}
                >
                  <Text
                    style={{
                      color: status === opt.value ? "#FFFFFF" : colors.text,
                      fontSize: 12,
                      fontWeight: "600"
                    }}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {!editingId && (
            <View style={{ gap: 6 }}>
              <Text style={[styles.label, { color: colors.textMuted }]}>
                Repetição / Terapias recorrentes (opcional)
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {(
                  [
                    ["none", "Única"],
                    ["weekly", "Semanal"],
                    ["biweekly", "Quinzenal"],
                    ["monthly", "Mensal"]
                  ] as const
                ).map(([val, lbl]) => (
                  <Pressable
                    key={val}
                    onPress={() => setRecurrencePattern(val)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: recurrencePattern === val ? colors.primary : colors.bg,
                        borderColor: colors.cardBorder
                      }
                    ]}
                  >
                    <Text
                      style={{
                        color: recurrencePattern === val ? "#FFFFFF" : colors.text,
                        fontSize: 12,
                        fontWeight: "600"
                      }}
                    >
                      {lbl}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {recurrencePattern !== "none" && (
                <TextInput
                  value={recurrenceCount}
                  onChangeText={setRecurrenceCount}
                  keyboardType="numeric"
                  placeholder="Quantidade de sessões (2 a 24)"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.input,
                    { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }
                  ]}
                />
              )}
            </View>
          )}

          <MobileProfessionalSelect
            label="Médico / Especialista"
            valueId={professionalId}
            onChange={(p) => {
              setProfessionalId(p.id);
              setProfessionalName(p.name);
            }}
          />

          <View style={{ gap: 4 }}>
            <Text style={[styles.label, { color: colors.textMuted }]}>Motivo / Queixa *</Text>
            <TextInput
              value={reason}
              onChangeText={setReason}
              placeholder="Ex.: Retorno de exames"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
            />
          </View>

          <View style={{ gap: 4 }}>
            <Text style={[styles.label, { color: colors.textMuted }]}>Local / Clínica</Text>
            <TextInput
              value={location}
              onChangeText={setLocation}
              placeholder="Ex.: Clínica Saúde, sala 204"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
            />
          </View>

          <View style={{ gap: 4 }}>
            <Text style={[styles.label, { color: colors.textMuted }]}>Anotações</Text>
            <TextInput
              value={conductSummary}
              onChangeText={setConductSummary}
              multiline
              placeholder="Anotações da consulta"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { minHeight: 72, backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
            />
          </View>

          <Pressable onPress={handleSave} style={[styles.primaryBtn, { backgroundColor: colors.primary }]}>
            <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>
              {editingId ? "Salvar Alterações" : "Salvar Consulta"}
            </Text>
          </Pressable>
        </View>
      )}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {(
          [
            ["all", `Todas (${items.length})`],
            ["scheduled", `Agendadas (${items.filter((i) => i.status === "scheduled").length})`],
            ["completed", `Realizadas (${items.filter((i) => i.status === "completed").length})`],
            ["canceled", `Canceladas (${items.filter((i) => i.status === "canceled").length})`]
          ] as const
        ).map(([val, lbl]) => (
          <Pressable
            key={val}
            onPress={() => setStatusFilter(val)}
            style={[
              styles.chip,
              {
                backgroundColor: statusFilter === val ? colors.primary : colors.card,
                borderColor: colors.cardBorder
              }
            ]}
          >
            <Text
              style={{
                color: statusFilter === val ? "#FFFFFF" : colors.text,
                fontSize: 12,
                fontWeight: "600"
              }}
            >
              {lbl}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {items
        .filter((a) => statusFilter === "all" || a.status === statusFilter)
        .map((a) => (
        <View key={a.id} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 11, fontWeight: "700", color: colors.primaryText }}>
                {formatDateTimeDisplay(a.startsAt)} • {statusLabelPtBr(a.status)}
              </Text>
              <Text style={{ fontSize: 15, fontWeight: "700", color: colors.text }}>{a.reason}</Text>
              <Text style={{ fontSize: 12, color: colors.textMuted }}>
                {a.professionalName || "Especialista"} {a.location ? `• ${a.location}` : ""}
              </Text>
            </View>
            {canEdit && (
              <View style={{ flexDirection: "row", gap: 6 }}>
                <Pressable onPress={() => startEdit(a)} style={{ padding: 5 }}>
                  <Pencil size={16} color={colors.textMuted} />
                </Pressable>
                <Pressable
                  onPress={async () => {
                    if (!user || !activeFamily) return;
                    await repository.deleteAppointment(activeFamily.id, a.id, user.uid);
                    await loadAll();
                  }}
                  style={{ padding: 5 }}
                >
                  <Trash2 size={16} color={colors.danger} />
                </Pressable>
              </View>
            )}
          </View>
          {a.conductSummary ? (
            <Text style={{ fontSize: 13, color: colors.text }}>{a.conductSummary}</Text>
          ) : null}
          {activeProfile && (
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Pressable
                onPress={() => void Linking.openURL(buildGoogleCalendarLink(a, activeProfile.name))}
                style={[styles.outlineBtn, { borderColor: colors.cardBorder, flex: 1 }]}
              >
                <CalendarPlus size={14} color={colors.primary} />
                <Text style={{ fontSize: 12, fontWeight: "600", color: colors.text }}>
                  Google Calendar
                </Text>
              </Pressable>
              <Pressable
                onPress={() => void handleExportIcs(a)}
                style={[styles.outlineBtn, { borderColor: colors.cardBorder, flex: 1 }]}
              >
                <Download size={14} color={colors.primary} />
                <Text style={{ fontSize: 12, fontWeight: "600", color: colors.text }}>
                  Outros (.ics)
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 14, gap: 12 },
  label: { fontSize: 12, fontWeight: "700" },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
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
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 8
  }
});
