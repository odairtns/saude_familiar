import React, { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import * as Linking from "expo-linking";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MessageCircle, Pencil, Phone, Plus, Trash2, X } from "lucide-react-native";
import {
  DENTAL_SPECIALTIES,
  MEDICAL_SPECIALTIES,
  REGISTRY_TYPES,
  THERAPY_SPECIALTIES,
  type Professional
} from "@saude-familiar/core";
import { useMobileApp } from "@/lib/mobile-context";

export default function SpecialistsScreen() {
  const insets = useSafeAreaInsets();
  const { user, colors, repository, activeFamily, canEdit } = useMobileApp();
  const [items, setItems] = useState<Professional[]>([]);
  const [showForm, setShowForm] = useState(false);

  const [editingId, setEditingId] = useState<string | undefined>();
  const [category, setCategory] = useState<Professional["category"]>("medical");
  const [name, setName] = useState("");
  const [specialty, setSpecialty] = useState<string>("Pediatra");
  const [registryType, setRegistryType] = useState<(typeof REGISTRY_TYPES)[number]>("CRM");
  const [registryNumber, setRegistryNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [notes, setNotes] = useState("");

  const loadAll = useCallback(async () => {
    if (!activeFamily) return;
    setItems(await repository.listProfessionals(activeFamily.id));
  }, [activeFamily, repository]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const specialties =
    category === "medical"
      ? MEDICAL_SPECIALTIES
      : category === "therapy"
        ? THERAPY_SPECIALTIES
        : DENTAL_SPECIALTIES;

  function resetForm() {
    setEditingId(undefined);
    setCategory("medical");
    setName("");
    setSpecialty("Pediatra");
    setRegistryType("CRM");
    setRegistryNumber("");
    setPhone("");
    setWhatsapp("");
    setNotes("");
  }

  function startEdit(p: Professional) {
    setEditingId(p.id);
    setCategory(p.category);
    setName(p.name);
    setSpecialty(p.specialty);
    setRegistryType(p.registryType ?? "CRM");
    setRegistryNumber(p.registryNumber || "");
    setPhone(p.phone || "");
    setWhatsapp(p.whatsapp || "");
    setNotes(p.notes || "");
    setShowForm(true);
  }

  async function handleSave() {
    if (!user || !activeFamily || !name.trim()) return;
    await repository.saveProfessional(
      activeFamily.id,
      {
        id: editingId,
        category,
        name: name.trim(),
        specialty,
        registryType,
        registryNumber: registryNumber.trim() || undefined,
        phone: phone.trim() || undefined,
        whatsapp: whatsapp.replace(/\D/g, "") || undefined,
        notes: notes.trim()
      },
      user.uid
    );
    resetForm();
    setShowForm(false);
    await loadAll();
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
          <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>Novo Especialista</Text>
        </Pressable>
      )}

      {showForm && (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ fontSize: 15, fontWeight: "700", color: colors.text }}>
              {editingId ? "Editar Especialista" : "Novo Especialista"}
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

          <Text style={[styles.label, { color: colors.textMuted }]}>Categoria</Text>
          <View style={{ flexDirection: "row", gap: 6 }}>
            {(
              [
                ["medical", "Médico", "Pediatra", "CRM"],
                ["therapy", "Terapeuta", "Fonoaudiologia", "CRFa"],
                ["dental", "Odontologia", "Dentista Clínico Geral", "CRO"]
              ] as const
            ).map(([val, lbl, defSp, defReg]) => (
              <Pressable
                key={val}
                onPress={() => {
                  setCategory(val);
                  setSpecialty(defSp);
                  setRegistryType(defReg);
                }}
                style={[
                  styles.chip,
                  { backgroundColor: category === val ? colors.primary : colors.bg, borderColor: colors.cardBorder }
                ]}
              >
                <Text style={{ color: category === val ? "#FFFFFF" : colors.text, fontSize: 12 }}>
                  {lbl}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={[styles.label, { color: colors.textMuted }]}>Especialidade</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {specialties.map((sp) => (
              <Pressable
                key={sp}
                onPress={() => setSpecialty(sp)}
                style={[
                  styles.chip,
                  { backgroundColor: specialty === sp ? colors.primarySoft : colors.bg, borderColor: colors.cardBorder }
                ]}
              >
                <Text style={{ color: colors.text, fontSize: 11 }}>{sp}</Text>
              </Pressable>
            ))}
          </ScrollView>

          <View style={{ gap: 4 }}>
            <Text style={[styles.label, { color: colors.textMuted }]}>Nome completo *</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Ex.: Dra. Marina Fictícia"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
            />
          </View>

          <View style={{ gap: 4 }}>
            <Text style={[styles.label, { color: colors.textMuted }]}>
              Registro Profissional ({registryType})
            </Text>
            <TextInput
              value={registryNumber}
              onChangeText={setRegistryNumber}
              placeholder={`Número ${registryType}`}
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
            />
          </View>

          <View style={{ flexDirection: "row", gap: 8 }}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.label, { color: colors.textMuted }]}>Telefone</Text>
              <TextInput
                value={phone}
                onChangeText={setPhone}
                placeholder="(11) 3000-1001"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
              />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.label, { color: colors.textMuted }]}>WhatsApp</Text>
              <TextInput
                value={whatsapp}
                onChangeText={setWhatsapp}
                placeholder="5511999991001"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
              />
            </View>
          </View>

          <View style={{ gap: 4 }}>
            <Text style={[styles.label, { color: colors.textMuted }]}>Observações</Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              multiline
              placeholder="Informações úteis sobre atendimento"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { minHeight: 56, backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
            />
          </View>

          <Pressable onPress={handleSave} style={[styles.primaryBtn, { backgroundColor: colors.primary }]}>
            <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>
              {editingId ? "Salvar Alterações" : "Salvar Especialista"}
            </Text>
          </Pressable>
        </View>
      )}

      {items.map((p) => (
        <View key={p.id} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 11, fontWeight: "700", color: colors.primaryText }}>
                {p.category === "medical" ? "Médico" : p.category === "therapy" ? "Terapeuta" : "Odontologia"} • {p.specialty}
              </Text>
              <Text style={{ fontSize: 15, fontWeight: "700", color: colors.text }}>{p.name}</Text>
              {p.registryNumber && (
                <Text style={{ fontSize: 12, color: colors.textMuted }}>
                  {p.registryType || "Reg"}: {p.registryNumber}
                </Text>
              )}
            </View>
            <View style={{ flexDirection: "row", gap: 6 }}>
              <Pressable onPress={() => startEdit(p)} style={{ padding: 5 }}>
                <Pencil size={16} color={colors.textMuted} />
              </Pressable>
              <Pressable
                onPress={async () => {
                  if (!user || !activeFamily) return;
                  await repository.deleteProfessional(activeFamily.id, p.id, user.uid);
                  await loadAll();
                }}
                style={{ padding: 5 }}
              >
                <Trash2 size={16} color={colors.danger} />
              </Pressable>
            </View>
          </View>
          {p.notes ? <Text style={{ fontSize: 12, color: colors.textMuted }}>{p.notes}</Text> : null}
          <View style={{ flexDirection: "row", gap: 8 }}>
            {p.phone && (
              <Pressable
                onPress={() => void Linking.openURL(`tel:${p.phone}`)}
                style={[styles.outlineBtn, { borderColor: colors.cardBorder, flex: 1 }]}
              >
                <Phone size={14} color={colors.primary} />
                <Text style={{ fontSize: 12, color: colors.text }}>Ligar</Text>
              </Pressable>
            )}
            {p.whatsapp && (
              <Pressable
                onPress={() => void Linking.openURL(`https://wa.me/${p.whatsapp}`)}
                style={[styles.outlineBtn, { borderColor: colors.cardBorder, flex: 1 }]}
              >
                <MessageCircle size={14} color={colors.success} />
                <Text style={{ fontSize: 12, color: colors.text }}>WhatsApp</Text>
              </Pressable>
            )}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 14, gap: 12 },
  label: { fontSize: 12, fontWeight: "700" },
  card: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 10 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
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
