import React, { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { AlertTriangle, ArrowRightLeft, Plus, Share2, Shield, Star } from "lucide-react-native";
import type { AssignableFamilyRole, FamilyInvite } from "@saude-familiar/core";
import { acceptInviteViaApi } from "@/lib/api-client";
import { useMobileApp } from "@/lib/mobile-context";

const WEB_BASE = (
  process.env.EXPO_PUBLIC_API_BASE_URL || "https://saudefamiliarprd.vercel.app"
).replace(/\/$/, "");

export default function FamilyScreen() {
  const router = useRouter();
  const {
    user,
    isDemo,
    colors,
    repository,
    families,
    activeFamily,
    defaultFamilyId,
    setDefaultFamily,
    profiles,
    selectFamily,
    refreshData,
    getIdToken
  } = useMobileApp();
  const [invites, setInvites] = useState<FamilyInvite[]>([]);
  const [inviteRole, setInviteRole] = useState<AssignableFamilyRole>("viewer");
  const [newFamName, setNewFamName] = useState("");
  const [joinFamilyId, setJoinFamilyId] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [moveProfileId, setMoveProfileId] = useState("");
  const [moveTargetFamilyId, setMoveTargetFamilyId] = useState("");

  const loadInvites = useCallback(async () => {
    if (!activeFamily) return;
    setInvites(await repository.listInvites(activeFamily.id));
  }, [activeFamily, repository]);

  useEffect(() => {
    void loadInvites();
  }, [loadInvites]);

  if (!user || !activeFamily) return null;
  const isAdmin = activeFamily.members[user.uid]?.role === "admin";
  const adminTargetFamilies = families.filter(
    (f) => f.id !== activeFamily.id && f.members[user.uid]?.role === "admin"
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.scroll}>
      <Pressable
        onPress={() => router.push("/more/privacy" as never)}
        style={[styles.outlineBtn, { borderColor: colors.cardBorder, backgroundColor: colors.card }]}
      >
        <Shield size={15} color={colors.primary} />
        <Text style={{ color: colors.text, fontWeight: "700", fontSize: 13 }}>
          Ver Trilha de Auditoria e LGPD
        </Text>
      </Pressable>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <Text style={{ fontSize: 14, fontWeight: "700", color: colors.text }}>Seus Núcleos</Text>
        <View style={{ gap: 8 }}>
          {families.map((fam) => {
            const isActive = fam.id === activeFamily.id;
            const isDefault = defaultFamilyId === fam.id;
            return (
              <View
                key={fam.id}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  borderWidth: 1,
                  borderRadius: 12,
                  paddingHorizontal: 10,
                  paddingVertical: 8,
                  backgroundColor: isActive ? colors.primarySoft : colors.bg,
                  borderColor: isActive ? colors.primary : colors.cardBorder
                }}
              >
                <Pressable onPress={() => selectFamily(fam.id)} style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontSize: 13, fontWeight: "700" }}>
                    {fam.name}
                  </Text>
                </Pressable>
                {isDefault ? (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                    <Star size={13} color={colors.primary} />
                    <Text style={{ fontSize: 11, fontWeight: "700", color: colors.primaryText }}>
                      Padrão
                    </Text>
                  </View>
                ) : (
                  <Pressable
                    onPress={async () => {
                      await setDefaultFamily(fam.id);
                      Alert.alert("Núcleo padrão", `"${fam.name}" abrirá por padrão.`);
                    }}
                    style={[styles.chip, { borderColor: colors.cardBorder, backgroundColor: colors.card }]}
                  >
                    <Text style={{ fontSize: 11, fontWeight: "600", color: colors.text }}>
                      Definir padrão
                    </Text>
                  </Pressable>
                )}
              </View>
            );
          })}
        </View>

        <View style={{ flexDirection: "row", gap: 8 }}>
          <TextInput
            value={newFamName}
            onChangeText={setNewFamName}
            placeholder="Novo núcleo (ex.: Guarda Sofia)"
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              { flex: 1, backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }
            ]}
          />
          <Pressable
            onPress={async () => {
              if (!newFamName.trim()) return;
              await repository.createFamily({
                name: newFamName.trim(),
                createdBy: user.uid,
                displayName: user.displayName,
                email: user.email
              });
              setNewFamName("");
              await refreshData();
            }}
            style={[styles.primaryBtn, { backgroundColor: colors.primary, paddingHorizontal: 14 }]}
          >
            <Plus size={18} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      {/* Mover Perfil entre Núcleos */}
      {isAdmin && profiles.length > 0 && adminTargetFamilies.length > 0 && (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <ArrowRightLeft size={16} color={colors.primary} />
            <Text style={{ fontSize: 14, fontWeight: "700", color: colors.text }}>
              Mover Perfil para Outro Núcleo
            </Text>
          </View>
          <Text style={{ fontSize: 12, color: colors.textMuted }}>
            Separe perfis pessoais de perfis compartilhados movendo o perfil e todos os seus dados clínicos.
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {profiles.map((p) => (
              <Pressable
                key={p.id}
                onPress={() => setMoveProfileId(p.id)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: moveProfileId === p.id ? colors.primary : colors.bg,
                    borderColor: colors.cardBorder
                  }
                ]}
              >
                <Text style={{ color: moveProfileId === p.id ? "#FFFFFF" : colors.text, fontSize: 12 }}>
                  {p.name}
                </Text>
              </Pressable>
            ))}
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {adminTargetFamilies.map((f) => (
              <Pressable
                key={f.id}
                onPress={() => setMoveTargetFamilyId(f.id)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: moveTargetFamilyId === f.id ? colors.primary : colors.bg,
                    borderColor: colors.cardBorder
                  }
                ]}
              >
                <Text
                  style={{ color: moveTargetFamilyId === f.id ? "#FFFFFF" : colors.text, fontSize: 12 }}
                >
                  Destino: {f.name}
                </Text>
              </Pressable>
            ))}
          </View>
          <Pressable
            disabled={!moveProfileId || !moveTargetFamilyId}
            onPress={async () => {
              try {
                const res = await repository.moveProfileToFamily(
                  activeFamily.id,
                  moveTargetFamilyId,
                  moveProfileId,
                  user.uid,
                  { uid: user.uid, displayName: user.displayName, email: user.email }
                );
                setMoveProfileId("");
                setMoveTargetFamilyId("");
                await refreshData();
                Alert.alert("Perfil movido", `"${res.profile.name}" foi movido com sucesso.`);
              } catch (err) {
                Alert.alert("Erro", err instanceof Error ? err.message : "Falha ao mover perfil.");
              }
            }}
            style={[
              styles.primaryBtn,
              {
                backgroundColor: colors.primary,
                paddingVertical: 10,
                opacity: !moveProfileId || !moveTargetFamilyId ? 0.5 : 1
              }
            ]}
          >
            <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 13 }}>Mover Perfil</Text>
          </Pressable>
        </View>
      )}

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <Text style={{ fontSize: 14, fontWeight: "700", color: colors.text }}>
          Membros ({Object.keys(activeFamily.members).length})
        </Text>
        {Object.entries(activeFamily.members).map(([uid, m]) => (
          <View key={uid} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 4 }}>
            <View>
              <Text style={{ fontSize: 13, fontWeight: "600", color: colors.text }}>
                {m.displayName}
                {uid === user.uid ? " (Você)" : ""}
              </Text>
              <Text style={{ fontSize: 11, color: colors.textMuted }}>{m.email}</Text>
            </View>
            <Text style={{ fontSize: 12, fontWeight: "700", color: colors.primaryText }}>
              {m.role === "admin" ? "Administrador" : m.role === "editor" ? "Editor" : "Leitor"}
            </Text>
          </View>
        ))}

        {isAdmin && (
          <>
            <View style={[styles.warningBox, { backgroundColor: colors.warningSoft }]}>
              <AlertTriangle size={15} color={colors.warning} />
              <Text style={{ flex: 1, fontSize: 11, color: colors.warning }}>
                O convite dá acesso a todos os {profiles.length} perfil(is) do núcleo{" "}
                {activeFamily.name}. Para compartilhar só 1 perfil, mova-o para um núcleo separado.
              </Text>
            </View>

            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {(
                [
                  ["viewer", "Leitor (só ver)"],
                  ["editor", "Editor (cadastra/edita/exclui registros)"],
                  ["admin", "Admin"]
                ] as const
              ).map(([role, label]) => (
                <Pressable
                  key={role}
                  onPress={() => setInviteRole(role)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: inviteRole === role ? colors.primary : colors.bg,
                      borderColor: colors.cardBorder
                    }
                  ]}
                >
                  <Text
                    style={{
                      color: inviteRole === role ? "#FFFFFF" : colors.text,
                      fontSize: 11,
                      fontWeight: "600"
                    }}
                  >
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Pressable
              onPress={async () => {
                const inv = await repository.createInvite(
                  activeFamily.id,
                  activeFamily.name,
                  inviteRole,
                  user.uid
                );
                Alert.alert("Convite gerado", `Núcleo: ${inv.familyId}\nCódigo: ${inv.code}`);
                await loadInvites();
              }}
              style={[styles.primaryBtn, { backgroundColor: colors.primary, paddingVertical: 11 }]}
            >
              <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>
                Gerar Convite ({inviteRole === "viewer" ? "Leitor" : inviteRole === "editor" ? "Editor" : "Admin"})
              </Text>
            </Pressable>
          </>
        )}

        {invites.map((inv) => (
          <View
            key={inv.code}
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              paddingVertical: 4
            }}
          >
            <Text style={{ fontSize: 12, color: colors.textMuted }}>
              Código: <Text style={{ fontWeight: "700", color: colors.text }}>{inv.code}</Text> (
              {inv.role === "viewer" ? "Leitor" : inv.role === "editor" ? "Editor" : "Admin"})
            </Text>
            {!inv.revoked && !inv.usedBy && (
              <Pressable
                onPress={() => {
                  const link = `${WEB_BASE}/familia?nucleo=${encodeURIComponent(inv.familyId)}&convite=${encodeURIComponent(inv.code)}`;
                  void Share.share({
                    message: `Convite Saúde Familiar (${activeFamily.name}): ${link}\nOu use Núcleo: ${inv.familyId} | Código: ${inv.code}`
                  });
                }}
                style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
              >
                <Share2 size={14} color={colors.primary} />
                <Text style={{ fontSize: 12, fontWeight: "700", color: colors.primaryText }}>
                  Enviar Link
                </Text>
              </Pressable>
            )}
          </View>
        ))}
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <Text style={{ fontSize: 14, fontWeight: "700", color: colors.text }}>Aceitar Convite</Text>
        <TextInput
          value={joinFamilyId}
          onChangeText={setJoinFamilyId}
          placeholder="ID do Núcleo Familiar"
          placeholderTextColor={colors.textMuted}
          style={[
            styles.input,
            { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }
          ]}
        />
        <TextInput
          value={joinCode}
          onChangeText={setJoinCode}
          autoCapitalize="characters"
          placeholder="Código do Convite"
          placeholderTextColor={colors.textMuted}
          style={[
            styles.input,
            { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }
          ]}
        />
        <Pressable
          onPress={async () => {
            if (isDemo) {
              Alert.alert("Modo Demo", "Convites entre contas reais funcionam com Firebase configurado.");
              return;
            }
            try {
              const token = await getIdToken();
              if (!token) throw new Error("Sessão expirada.");
              const res = await acceptInviteViaApi({
                familyId: joinFamilyId.trim(),
                code: joinCode.trim(),
                idToken: token
              });
              Alert.alert("Sucesso", `Você entrou em "${res.familyName}" como ${res.role}.`);
              setJoinFamilyId("");
              setJoinCode("");
              await refreshData();
            } catch (err) {
              Alert.alert("Erro", err instanceof Error ? err.message : "Convite inválido.");
            }
          }}
          style={[styles.primaryBtn, { backgroundColor: colors.primary, paddingVertical: 11 }]}
        >
          <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>Entrar no Núcleo</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 14, paddingBottom: 40, gap: 12 },
  card: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 10 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14 },
  primaryBtn: { alignItems: "center", justifyContent: "center", borderRadius: 12 },
  outlineBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 11
  },
  warningBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    borderRadius: 12,
    padding: 10
  }
});
