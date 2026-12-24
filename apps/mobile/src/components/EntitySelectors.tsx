import React, { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Plus, X } from "lucide-react-native";
import {
  DENTAL_SPECIALTIES,
  MEDICAL_SPECIALTIES,
  REGISTRY_TYPES,
  THERAPY_SPECIALTIES,
  type Lab,
  type Professional
} from "@saude-familiar/core";
import { useMobileApp } from "@/lib/mobile-context";

interface ProfessionalSelectProps {
  label?: string;
  valueId?: string;
  onChange: (prof: { id?: string; name?: string }) => void;
}

export function MobileProfessionalSelect({
  label = "Médico / Especialista",
  valueId,
  onChange
}: ProfessionalSelectProps) {
  const { user, repository, activeFamily, colors } = useMobileApp();
  const [items, setItems] = useState<Professional[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const [category, setCategory] = useState<Professional["category"]>("medical");
  const [name, setName] = useState("");
  const [specialty, setSpecialty] = useState<string>("Pediatra");
  const [registryType, setRegistryType] = useState<(typeof REGISTRY_TYPES)[number]>("CRM");
  const [registryNumber, setRegistryNumber] = useState("");

  useEffect(() => {
    if (!activeFamily) return;
    void repository.listProfessionals(activeFamily.id).then(setItems);
  }, [activeFamily, repository]);

  const selected = items.find((i) => i.id === valueId);
  const specialties =
    category === "medical"
      ? MEDICAL_SPECIALTIES
      : category === "therapy"
        ? THERAPY_SPECIALTIES
        : DENTAL_SPECIALTIES;

  async function handleQuickCreate() {
    if (!user || !activeFamily || !name.trim()) return;
    const created = await repository.saveProfessional(
      activeFamily.id,
      {
        category,
        name: name.trim(),
        specialty,
        registryType,
        registryNumber: registryNumber.trim() || undefined,
        notes: ""
      },
      user.uid
    );
    setItems((prev) => [...prev, created]);
    onChange({ id: created.id, name: created.name });
    setCreating(false);
    setPickerOpen(false);
    setName("");
    setRegistryNumber("");
  }

  return (
    <View style={{ gap: 4 }}>
      <Text style={{ fontSize: 12, fontWeight: "600", color: colors.textMuted }}>{label}</Text>
      <Pressable
        onPress={() => setPickerOpen(true)}
        style={[
          styles.selectorBtn,
          { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }
        ]}
      >
        <Text style={{ color: selected ? colors.text : colors.textMuted, fontSize: 14 }}>
          {selected ? `${selected.name} — ${selected.specialty}` : "Selecionar especialista..."}
        </Text>
      </Pressable>

      <Modal visible={pickerOpen} transparent animationType="slide">
        <View style={styles.backdrop}>
          <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <View style={styles.sheetHeader}>
              <Text style={{ fontSize: 16, fontWeight: "700", color: colors.text }}>
                {creating ? "Novo Profissional" : label}
              </Text>
              <Pressable
                onPress={() => {
                  setCreating(false);
                  setPickerOpen(false);
                }}
              >
                <X size={20} color={colors.textMuted} />
              </Pressable>
            </View>

            {!creating ? (
              <>
                <Pressable
                  onPress={() => setCreating(true)}
                  style={[styles.inlineCreateBtn, { backgroundColor: colors.primarySoft }]}
                >
                  <Plus size={16} color={colors.primary} />
                  <Text style={{ color: colors.primaryText, fontWeight: "700", fontSize: 13 }}>
                    Cadastrar novo profissional
                  </Text>
                </Pressable>
                <ScrollView style={{ maxHeight: 320 }}>
                  <Pressable
                    onPress={() => {
                      onChange({ id: undefined, name: undefined });
                      setPickerOpen(false);
                    }}
                    style={styles.optionRow}
                  >
                    <Text style={{ color: colors.textMuted, fontSize: 14 }}>Não vinculado</Text>
                  </Pressable>
                  {items.map((p) => (
                    <Pressable
                      key={p.id}
                      onPress={() => {
                        onChange({ id: p.id, name: p.name });
                        setPickerOpen(false);
                      }}
                      style={[styles.optionRow, { borderTopColor: colors.cardBorder, borderTopWidth: 1 }]}
                    >
                      <Text style={{ color: colors.text, fontWeight: "600", fontSize: 14 }}>
                        {p.name}
                      </Text>
                      <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                        {p.specialty}
                        {p.registryNumber ? ` • ${p.registryType || "Reg"} ${p.registryNumber}` : ""}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </>
            ) : (
              <ScrollView contentContainerStyle={{ gap: 10 }}>
                <View style={{ flexDirection: "row", gap: 6 }}>
                  {(
                    [
                      ["medical", "Médico", "Pediatra", "CRM"],
                      ["therapy", "Terapeuta", "Fonoaudiologia", "CRFa"],
                      ["dental", "Dentista", "Dentista Clínico Geral", "CRO"]
                    ] as const
                  ).map(([val, lbl, defSpec, defReg]) => (
                    <Pressable
                      key={val}
                      onPress={() => {
                        setCategory(val);
                        setSpecialty(defSpec);
                        setRegistryType(defReg);
                      }}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: category === val ? colors.primary : colors.bg,
                          borderColor: colors.cardBorder
                        }
                      ]}
                    >
                      <Text style={{ color: category === val ? "#FFFFFF" : colors.text, fontSize: 12 }}>
                        {lbl}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Nome do profissional *"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.input,
                    { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }
                  ]}
                />

                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                  {specialties.slice(0, 8).map((sp) => (
                    <Pressable
                      key={sp}
                      onPress={() => setSpecialty(sp)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: specialty === sp ? colors.primary : colors.bg,
                          borderColor: colors.cardBorder
                        }
                      ]}
                    >
                      <Text style={{ color: specialty === sp ? "#FFFFFF" : colors.text, fontSize: 11 }}>
                        {sp}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>

                <TextInput
                  value={registryNumber}
                  onChangeText={setRegistryNumber}
                  placeholder={`Número ${registryType} (opcional)`}
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.input,
                    { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }
                  ]}
                />

                <Pressable
                  onPress={handleQuickCreate}
                  style={[styles.saveBtn, { backgroundColor: colors.primary }]}
                >
                  <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>Salvar e Selecionar</Text>
                </Pressable>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

interface LabSelectProps {
  label?: string;
  valueId?: string;
  onChange: (lab: { id?: string; name?: string }) => void;
}

export function MobileLabSelect({
  label = "Laboratório / Clínica",
  valueId,
  onChange
}: LabSelectProps) {
  const { user, repository, activeFamily, colors } = useMobileApp();
  const [items, setItems] = useState<Lab[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [newName, setNewName] = useState("");

  useEffect(() => {
    if (!activeFamily) return;
    void repository.listLabs(activeFamily.id).then(setItems);
  }, [activeFamily, repository]);

  const selected = items.find((i) => i.id === valueId);

  async function handleQuickCreate() {
    if (!user || !activeFamily || !newName.trim()) return;
    const created = await repository.saveLab(
      activeFamily.id,
      { name: newName.trim(), type: "lab", notes: "" },
      user.uid
    );
    setItems((prev) => [...prev, created]);
    onChange({ id: created.id, name: created.name });
    setNewName("");
    setPickerOpen(false);
  }

  return (
    <View style={{ gap: 4 }}>
      <Text style={{ fontSize: 12, fontWeight: "600", color: colors.textMuted }}>{label}</Text>
      <Pressable
        onPress={() => setPickerOpen(true)}
        style={[
          styles.selectorBtn,
          { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }
        ]}
      >
        <Text style={{ color: selected ? colors.text : colors.textMuted, fontSize: 14 }}>
          {selected ? selected.name : "Selecionar laboratório..."}
        </Text>
      </Pressable>

      <Modal visible={pickerOpen} transparent animationType="slide">
        <View style={styles.backdrop}>
          <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <View style={styles.sheetHeader}>
              <Text style={{ fontSize: 16, fontWeight: "700", color: colors.text }}>{label}</Text>
              <Pressable onPress={() => setPickerOpen(false)}>
                <X size={20} color={colors.textMuted} />
              </Pressable>
            </View>

            <View style={{ flexDirection: "row", gap: 8 }}>
              <TextInput
                value={newName}
                onChangeText={setNewName}
                placeholder="Adicionar novo laboratório..."
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.input,
                  {
                    flex: 1,
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                    color: colors.text
                  }
                ]}
              />
              <Pressable
                onPress={handleQuickCreate}
                style={[styles.saveBtn, { backgroundColor: colors.primary, paddingHorizontal: 14 }]}
              >
                <Plus size={18} color="#FFFFFF" />
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 300 }}>
              <Pressable
                onPress={() => {
                  onChange({ id: undefined, name: undefined });
                  setPickerOpen(false);
                }}
                style={styles.optionRow}
              >
                <Text style={{ color: colors.textMuted, fontSize: 14 }}>Não informado</Text>
              </Pressable>
              {items.map((l) => (
                <Pressable
                  key={l.id}
                  onPress={() => {
                    onChange({ id: l.id, name: l.name });
                    setPickerOpen(false);
                  }}
                  style={[styles.optionRow, { borderTopColor: colors.cardBorder, borderTopWidth: 1 }]}
                >
                  <Text style={{ color: colors.text, fontWeight: "600", fontSize: 14 }}>{l.name}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  selectorBtn: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 11 },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, padding: 18, gap: 12 },
  sheetHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  inlineCreateBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    padding: 10,
    borderRadius: 12
  },
  optionRow: { paddingVertical: 12, gap: 2 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14 },
  saveBtn: { alignItems: "center", justifyContent: "center", borderRadius: 12, paddingVertical: 12 }
});
