import React, { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { Calendar, Clock, X } from "lucide-react-native";
import { useMobileApp } from "@/lib/mobile-context";

interface MobileDatePickerFieldProps {
  label: string;
  /** YYYY-MM-DD (mode="date") or YYYY-MM-DDTHH:MM (mode="datetime") */
  value: string;
  onChange: (nextIso: string) => void;
  mode?: "date" | "datetime";
  placeholder?: string;
  optional?: boolean;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function parseIsoToDate(value: string): Date {
  if (!value) return new Date();
  const clean = value.trim();
  // Match YYYY-MM-DD or YYYY-MM-DDTHH:MM
  const match = clean.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    const hour = match[4] ? Number(match[4]) : 9;
    const minute = match[5] ? Number(match[5]) : 0;
    const d = new Date(year, month, day, hour, minute, 0, 0);
    if (!Number.isNaN(d.getTime())) return d;
  }
  const parsed = new Date(clean);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

function formatDateIso(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function formatDateTimeIso(d: Date): string {
  return `${formatDateIso(d)}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function formatDisplayPtBr(value: string, mode: "date" | "datetime"): string {
  if (!value) return "";
  const d = parseIsoToDate(value);
  const datePart = `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
  if (mode === "datetime") {
    return `${datePart} às ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }
  return datePart;
}

export function MobileDatePickerField({
  label,
  value,
  onChange,
  mode = "date",
  placeholder = "Selecionar data",
  optional = false
}: MobileDatePickerFieldProps) {
  const { colors } = useMobileApp();
  const [step, setStep] = useState<"closed" | "date" | "time">("closed");
  const [tempDate, setTempDate] = useState<Date>(() => parseIsoToDate(value));

  function openPicker() {
    setTempDate(parseIsoToDate(value));
    setStep("date");
  }

  function handleDateChange(event: DateTimePickerEvent, selected?: Date) {
    if (event.type === "dismissed" || !selected) {
      setStep("closed");
      return;
    }
    if (mode === "date") {
      setStep("closed");
      onChange(formatDateIso(selected));
    } else {
      // Preserve current hour/minute while updating date, then open time picker
      const merged = new Date(
        selected.getFullYear(),
        selected.getMonth(),
        selected.getDate(),
        tempDate.getHours(),
        tempDate.getMinutes()
      );
      setTempDate(merged);
      setStep("time");
    }
  }

  function handleTimeChange(event: DateTimePickerEvent, selected?: Date) {
    setStep("closed");
    if (event.type === "dismissed" || !selected) return;
    const merged = new Date(
      tempDate.getFullYear(),
      tempDate.getMonth(),
      tempDate.getDate(),
      selected.getHours(),
      selected.getMinutes()
    );
    onChange(formatDateTimeIso(merged));
  }

  const display = formatDisplayPtBr(value, mode);

  return (
    <View style={{ gap: 4 }}>
      <Text style={[styles.label, { color: colors.textMuted }]}>{label}</Text>
      <View
        style={[
          styles.field,
          { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }
        ]}
      >
        <Pressable
          onPress={openPicker}
          style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 10 }}
        >
          {mode === "datetime" ? (
            <Clock size={16} color={colors.primary} />
          ) : (
            <Calendar size={16} color={colors.primary} />
          )}
          <Text
            style={{
              fontSize: 14,
              color: display ? colors.text : colors.textMuted,
              flex: 1
            }}
          >
            {display || placeholder}
          </Text>
        </Pressable>
        {optional && Boolean(value) && (
          <Pressable onPress={() => onChange("")} style={{ padding: 6 }}>
            <X size={15} color={colors.textMuted} />
          </Pressable>
        )}
      </View>

      {step === "date" && (
        <DateTimePicker
          value={tempDate}
          mode="date"
          display={Platform.OS === "ios" ? "spinner" : "default"}
          onChange={handleDateChange}
        />
      )}
      {step === "time" && (
        <DateTimePicker
          value={tempDate}
          mode="time"
          is24Hour
          display={Platform.OS === "ios" ? "spinner" : "default"}
          onChange={handleTimeChange}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 12, fontWeight: "700" },
  field: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12
  }
});
