import React, { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams } from "expo-router";
import { ChevronDown, ChevronUp, Plus, Save } from "lucide-react-native";
import {
  BIRTH_TYPES,
  BLOOD_TYPES,
  RELATIONSHIPS,
  SEX_OPTIONS,
  shouldSuggestPerinatalArchive,
  type BloodType,
  type PerinatalHistory
} from "@saude-familiar/core";
import { MobileDatePickerField } from "@/components/MobileDatePickerField";
import { useMobileApp } from "@/lib/mobile-context";

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ preset?: string }>();
  const { user, colors, repository, activeFamily, profiles, activeProfile, canEdit, selectProfile, refreshData } =
    useMobileApp();

  const [editingId, setEditingId] = useState<string | undefined>(activeProfile?.id);
  const [selectedPreset, setSelectedPreset] = useState<"self" | "adult_dependent" | "child">(
    params.preset === "dependent" ? "adult_dependent" : "self"
  );
  const [profileType, setProfileType] = useState<"child" | "adult">(
    activeProfile?.profileType ?? "adult"
  );
  const [name, setName] = useState(
    activeProfile?.name ??
      (params.preset !== "dependent" && user?.displayName && !user.isDemo ? user.displayName : "")
  );
  const [birthDate, setBirthDate] = useState(activeProfile?.birthDate ?? "");
  const [relationship, setRelationship] = useState<string>(
    activeProfile?.relationship ?? (params.preset === "dependent" ? "Pai" : "Titular (Eu)")
  );
  const [sex, setSex] = useState<string>(activeProfile?.sex ?? "");
  const [bloodType, setBloodType] = useState<BloodType>(activeProfile?.bloodType ?? "Não informado");
  const [allergies, setAllergies] = useState(activeProfile?.allergies.join(", ") ?? "");
  const [conditions, setConditions] = useState(activeProfile?.chronicConditions.join(", ") ?? "");
  const [showPerinatal, setShowPerinatal] = useState(
    activeProfile ? activeProfile.showPerinatalInSummary && activeProfile.profileType === "child" : false
  );
  const [expandPerinatal, setExpandPerinatal] = useState(false);
  const [gestationWeeks, setGestationWeeks] = useState(
    activeProfile?.perinatalHistory?.gestation?.gestationWeeks
      ? String(activeProfile.perinatalHistory.gestation.gestationWeeks)
      : ""
  );
  const [gestationComplications, setGestationComplications] = useState(
    activeProfile?.perinatalHistory?.gestation?.complications ?? ""
  );
  const [birthType, setBirthType] = useState<
    "normal" | "cesarea" | "forceps" | "outro" | undefined
  >(activeProfile?.perinatalHistory?.birth?.birthType);
  const [birthWeight, setBirthWeight] = useState(
    activeProfile?.perinatalHistory?.birth?.birthWeightGrams
      ? String(activeProfile.perinatalHistory.birth.birthWeightGrams)
      : ""
  );
  const [birthLength, setBirthLength] = useState(
    activeProfile?.perinatalHistory?.birth?.birthLengthCm
      ? String(activeProfile.perinatalHistory.birth.birthLengthCm)
      : ""
  );
  const [apgar1, setApgar1] = useState(
    activeProfile?.perinatalHistory?.birth?.apgar1 !== undefined
      ? String(activeProfile.perinatalHistory.birth.apgar1)
      : ""
  );
  const [apgar5, setApgar5] = useState(
    activeProfile?.perinatalHistory?.birth?.apgar5 !== undefined
      ? String(activeProfile.perinatalHistory.birth.apgar5)
      : ""
  );
  const [neonatalNotes, setNeonatalNotes] = useState(
    activeProfile?.perinatalHistory?.birth?.nicuNotes ?? ""
  );

  useEffect(() => {
    if (!activeProfile) return;
    setEditingId(activeProfile.id);
    setProfileType(activeProfile.profileType);
    setName(activeProfile.name);
    setBirthDate(activeProfile.birthDate);
    setRelationship(activeProfile.relationship);
    setSex(activeProfile.sex);
    setBloodType(activeProfile.bloodType);
    setAllergies(activeProfile.allergies.join(", "));
    setConditions(activeProfile.chronicConditions.join(", "));
    setShowPerinatal(activeProfile.showPerinatalInSummary && activeProfile.profileType === "child");
    setGestationWeeks(
      activeProfile.perinatalHistory?.gestation?.gestationWeeks
        ? String(activeProfile.perinatalHistory.gestation.gestationWeeks)
        : ""
    );
    setGestationComplications(activeProfile.perinatalHistory?.gestation?.complications ?? "");
    setBirthType(activeProfile.perinatalHistory?.birth?.birthType);
    setBirthWeight(
      activeProfile.perinatalHistory?.birth?.birthWeightGrams
        ? String(activeProfile.perinatalHistory.birth.birthWeightGrams)
        : ""
    );
    setBirthLength(
      activeProfile.perinatalHistory?.birth?.birthLengthCm
        ? String(activeProfile.perinatalHistory.birth.birthLengthCm)
        : ""
    );
    setApgar1(
      activeProfile.perinatalHistory?.birth?.apgar1 !== undefined
        ? String(activeProfile.perinatalHistory.birth.apgar1)
        : ""
    );
    setApgar5(
      activeProfile.perinatalHistory?.birth?.apgar5 !== undefined
        ? String(activeProfile.perinatalHistory.birth.apgar5)
        : ""
    );
    setNeonatalNotes(activeProfile.perinatalHistory?.birth?.nicuNotes ?? "");
  }, [activeProfile]);

  function applyQuickPreset(preset: "self" | "adult_dependent" | "child") {
    setSelectedPreset(preset);
    const ownerName = user?.displayName?.trim() || "";
    if (preset === "self") {
      setProfileType("adult");
      setRelationship("Titular (Eu)");
      if (!name.trim() && ownerName && !user?.isDemo) {
        setName(ownerName);
      }
      setShowPerinatal(false);
      setExpandPerinatal(false);
    } else if (preset === "adult_dependent") {
      setProfileType("adult");
      setRelationship("Pai");
      if (ownerName && name.trim() === ownerName) setName("");
      setSex("");
      setShowPerinatal(false);
      setExpandPerinatal(false);
    } else {
      setProfileType("child");
      setRelationship("Filho(a)");
      if (ownerName && name.trim() === ownerName) setName("");
      setSex("");
      setShowPerinatal(true);
      setExpandPerinatal(false);
    }
  }

  function startNew() {
    const initialPreset = profiles.length === 0 ? "self" : "adult_dependent";
    setEditingId(undefined);
    setSelectedPreset(initialPreset);
    setProfileType("adult");
    setName(
      initialPreset === "self" && user?.displayName && !user.isDemo ? user.displayName : ""
    );
    setBirthDate("");
    setRelationship(initialPreset === "self" ? "Titular (Eu)" : "Pai");
    setSex("");
    setBloodType("Não informado");
    setAllergies("");
    setConditions("");
    setShowPerinatal(false);
    setExpandPerinatal(false);
    setGestationWeeks("");
    setGestationComplications("");
    setBirthType(undefined);
    setBirthWeight("");
    setBirthLength("");
    setApgar1("");
    setApgar5("");
    setNeonatalNotes("");
  }

  async function handleSave() {
    if (!canEdit) return;
    if (!user || !activeFamily || !name.trim() || !birthDate.trim() || !sex.trim()) {
      Alert.alert("Campos obrigatórios", "Informe nome completo, data de nascimento e sexo.");
      return;
    }
    const hasPerinatalData = Boolean(
      gestationWeeks ||
        gestationComplications.trim() ||
        birthType ||
        birthWeight ||
        birthLength ||
        apgar1 ||
        apgar5 ||
        neonatalNotes.trim()
    );
    const perinatal: PerinatalHistory = {
      gestation: {
        gestationWeeks: gestationWeeks ? Number(gestationWeeks) : undefined,
        complications: gestationComplications.trim() || undefined
      },
      birth: {
        birthType,
        birthWeightGrams: birthWeight ? Number(birthWeight) : undefined,
        birthLengthCm: birthLength ? Number(birthLength) : undefined,
        apgar1: apgar1 ? Number(apgar1) : undefined,
        apgar5: apgar5 ? Number(apgar5) : undefined,
        nicuNotes: neonatalNotes.trim() || undefined
      }
    };
    const saved = await repository.saveProfile(
      activeFamily.id,
      {
        id: editingId,
        profileType,
        name: name.trim(),
        birthDate: birthDate.trim(),
        relationship,
        sex,
        bloodType,
        allergies: allergies
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        chronicConditions: conditions
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        perinatalHistory: profileType === "child" || hasPerinatalData ? perinatal : null,
        showPerinatalInSummary: showPerinatal,
        notes: ""
      },
      user.uid
    );
    await refreshData();
    selectProfile(saved.id);
    Alert.alert("Salvo", "Ficha do perfil atualizada com sucesso.");
  }

  const suggestArchive =
    Boolean(birthDate) &&
    shouldSuggestPerinatalArchive({
      birthDate,
      showPerinatalInSummary: showPerinatal,
      perinatalHistory: gestationWeeks || birthWeight ? { gestation: {}, birth: {} } : null
    });

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={[styles.scroll, { paddingBottom: Math.max(insets.bottom, 20) + 24 }]}
    >
      <Pressable onPress={startNew} style={[styles.outlineBtn, { borderColor: colors.cardBorder }]}>
        <Plus size={15} color={colors.primary} />
        <Text style={{ color: colors.text, fontWeight: "700", fontSize: 13 }}>Criar Novo Perfil</Text>
      </Pressable>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        {!editingId ? (
          <>
            <Text style={[styles.label, { color: colors.textMuted }]}>Quem você está cadastrando?</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {(
                [
                  ["self", "Meu perfil (Adulto)"],
                  ["adult_dependent", "Familiar Adulto / Idoso"],
                  ["child", "Criança / Adolescente"]
                ] as const
              ).map(([val, lbl]) => (
                <Pressable
                  key={val}
                  onPress={() => applyQuickPreset(val)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selectedPreset === val ? colors.primary : colors.bg,
                      borderColor: selectedPreset === val ? colors.primary : colors.cardBorder
                    }
                  ]}
                >
                  <Text
                    style={{
                      color: selectedPreset === val ? "#FFFFFF" : colors.text,
                      fontSize: 12,
                      fontWeight: "600"
                    }}
                  >
                    {lbl}
                  </Text>
                </Pressable>
              ))}
            </View>
          </>
        ) : (
          <>
            <Text style={[styles.label, { color: colors.textMuted }]}>Tipo de Perfil</Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {(
                [
                  ["child", "Criança"],
                  ["adult", "Adulto"]
                ] as const
              ).map(([val, lbl]) => (
                <Pressable
                  key={val}
                  onPress={() => setProfileType(val)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: profileType === val ? colors.primary : colors.bg,
                      borderColor: colors.cardBorder
                    }
                  ]}
                >
                  <Text style={{ color: profileType === val ? "#FFFFFF" : colors.text, fontSize: 12 }}>
                    {lbl}
                  </Text>
                </Pressable>
              ))}
            </View>
          </>
        )}

        <View style={{ gap: 4 }}>
          <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Nome completo *</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Ex.: Lucas Exemplo"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
          />
        </View>

        <MobileDatePickerField
          label="Data de Nascimento *"
          value={birthDate}
          onChange={setBirthDate}
          mode="date"
          placeholder="Selecionar data de nascimento"
        />

        <Text style={[styles.label, { color: colors.textMuted }]}>Parentesco</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {RELATIONSHIPS.map((rel) => (
            <Pressable
              key={rel}
              onPress={() => setRelationship(rel)}
              style={[
                styles.chip,
                { backgroundColor: relationship === rel ? colors.primary : colors.bg, borderColor: colors.cardBorder }
              ]}
            >
              <Text style={{ color: relationship === rel ? "#FFFFFF" : colors.text, fontSize: 11 }}>{rel}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <Text style={[styles.label, { color: colors.textMuted }]}>Sexo</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {SEX_OPTIONS.map((opt) => (
            <Pressable
              key={opt}
              onPress={() => setSex(opt)}
              style={[
                styles.chip,
                { backgroundColor: sex === opt ? colors.primary : colors.bg, borderColor: colors.cardBorder }
              ]}
            >
              <Text style={{ color: sex === opt ? "#FFFFFF" : colors.text, fontSize: 11 }}>{opt}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <Text style={[styles.label, { color: colors.textMuted }]}>Tipo Sanguíneo</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {BLOOD_TYPES.map((bt) => (
            <Pressable
              key={bt}
              onPress={() => setBloodType(bt)}
              style={[
                styles.chip,
                { backgroundColor: bloodType === bt ? colors.primary : colors.bg, borderColor: colors.cardBorder }
              ]}
            >
              <Text style={{ color: bloodType === bt ? "#FFFFFF" : colors.text, fontSize: 11 }}>{bt}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={{ gap: 4 }}>
          <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>
            Alergias (separadas por vírgula)
          </Text>
          <TextInput
            value={allergies}
            onChangeText={setAllergies}
            placeholder="Ex.: Dipirona, Proteína do leite"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
          />
        </View>

        <View style={{ gap: 4 }}>
          <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>
            Condições crônicas (separadas por vírgula)
          </Text>
          <TextInput
            value={conditions}
            onChangeText={setConditions}
            placeholder="Ex.: Rinite alérgica, Asma"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
          />
        </View>
      </View>

      {(profileType === "child" || Boolean(gestationWeeks || birthWeight)) && (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: "700", color: colors.text }}>
                Dados Gestacionais e Perinatais
              </Text>
              <Text style={{ fontSize: 11, color: colors.textMuted }}>
                Incluir no Dossiê PDF (opcional)
              </Text>
            </View>
            <Switch value={showPerinatal} onValueChange={setShowPerinatal} />
          </View>
          {suggestArchive && (
            <Text style={{ fontSize: 11, color: colors.warning }}>
              Este perfil já tem 12+ anos. Você pode desativar o interruptor acima para arquivar os dados
              perinatais do Dossiê PDF sem apagá-los.
            </Text>
          )}
          <Pressable
            onPress={() => setExpandPerinatal((v) => !v)}
            style={[styles.outlineBtn, { borderColor: colors.cardBorder }]}
          >
            {expandPerinatal ? (
              <ChevronUp size={15} color={colors.primary} />
            ) : (
              <ChevronDown size={15} color={colors.primary} />
            )}
            <Text style={{ color: colors.primaryText, fontSize: 12, fontWeight: "700" }}>
              {expandPerinatal
                ? "Recolher dados de gestação e nascimento"
                : "Preencher ou ver dados de gestação e nascimento (opcional)"}
            </Text>
          </Pressable>
          {expandPerinatal && (
          <View style={{ gap: 10 }}>
            <Text style={[styles.label, { color: colors.primaryText }]}>Bloco 1 — Gestação</Text>
            <View style={{ gap: 4 }}>
              <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>
                Idade Gestacional (semanas)
              </Text>
              <TextInput
                value={gestationWeeks}
                onChangeText={setGestationWeeks}
                keyboardType="numeric"
                placeholder="Ex.: 38"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
              />
            </View>
            <View style={{ gap: 4 }}>
              <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>
                Intercorrências na Gestação
              </Text>
              <TextInput
                value={gestationComplications}
                onChangeText={setGestationComplications}
                multiline
                placeholder="Ex.: Pré-eclâmpsia, diabetes gestacional (opcional)"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { minHeight: 54, backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
              />
            </View>

            <Text style={[styles.label, { color: colors.primaryText, marginTop: 4 }]}>
              Bloco 2 — Parto e Nascimento
            </Text>
            <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Tipo de Parto</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {BIRTH_TYPES.map((bt) => (
                <Pressable
                  key={bt.value}
                  onPress={() => setBirthType(bt.value)}
                  style={[
                    styles.chip,
                    { backgroundColor: birthType === bt.value ? colors.primary : colors.bg, borderColor: colors.cardBorder }
                  ]}
                >
                  <Text style={{ color: birthType === bt.value ? "#FFFFFF" : colors.text, fontSize: 11 }}>
                    {bt.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <View style={{ flexDirection: "row", gap: 8 }}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>
                  Peso ao Nascer (gramas)
                </Text>
                <TextInput
                  value={birthWeight}
                  onChangeText={setBirthWeight}
                  keyboardType="numeric"
                  placeholder="Ex.: 3120"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
                />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>
                  Comprimento (cm)
                </Text>
                <TextInput
                  value={birthLength}
                  onChangeText={setBirthLength}
                  keyboardType="numeric"
                  placeholder="Ex.: 49"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
                />
              </View>
            </View>

            <View style={{ flexDirection: "row", gap: 8 }}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>APGAR 1º min</Text>
                <TextInput
                  value={apgar1}
                  onChangeText={setApgar1}
                  keyboardType="numeric"
                  placeholder="0 a 10"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
                />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>APGAR 5º min</Text>
                <TextInput
                  value={apgar5}
                  onChangeText={setApgar5}
                  keyboardType="numeric"
                  placeholder="0 a 10"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
                />
              </View>
            </View>

            <View style={{ gap: 4 }}>
              <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>
                Observações Neonatais (UTI, icterícia, etc.)
              </Text>
              <TextInput
                value={neonatalNotes}
                onChangeText={setNeonatalNotes}
                multiline
                placeholder="Informações relevantes do período neonatal"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { minHeight: 54, backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
              />
            </View>
          </View>
        )}
        </View>
      )}

      {canEdit && (
        <Pressable onPress={handleSave} style={[styles.primaryBtn, { backgroundColor: colors.primary }]}>
          <Save size={16} color="#FFFFFF" />
          <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>Salvar Ficha do Perfil</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 14, gap: 12 },
  card: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 10 },
  label: { fontSize: 11, fontWeight: "700", textTransform: "uppercase" },
  fieldLabel: { fontSize: 12, fontWeight: "700" },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14 },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 12,
    paddingVertical: 13
  },
  outlineBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10
  }
});
