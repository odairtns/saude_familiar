import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { useRouter } from "expo-router";
import { HeartPulse, ShieldCheck, Sparkles } from "lucide-react-native";
import { NON_DIAGNOSTIC_DISCLAIMER } from "@saude-familiar/core";
import { useMobileApp } from "@/lib/mobile-context";

export default function LoginScreen() {
  const router = useRouter();
  const { user, colors, firebaseReady, enterDemoMode, signInWithEmail, signUpWithEmail } =
    useMobileApp();

  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      router.replace("/(tabs)");
    }
  }, [user, router]);

  async function handleDemo() {
    setError(null);
    setSubmitting(true);
    try {
      await enterDemoMode();
      router.replace("/(tabs)");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao entrar no Modo Demonstração.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEmailSubmit() {
    if (!email.trim() || password.length < 6) {
      setError("Informe e-mail válido e senha com ao menos 6 caracteres.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      if (mode === "signup") {
        await signUpWithEmail(name.trim() || email.split("@")[0], email.trim(), password);
      } else {
        await signInWithEmail(email.trim(), password);
      }
      router.replace("/(tabs)");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha na autenticação.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.brand}>
          <View style={[styles.logoBox, { backgroundColor: colors.primary }]}>
            <HeartPulse size={32} color="#FFFFFF" />
          </View>
          <Text style={[styles.title, { color: colors.text }]}>Saúde Familiar</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            Modo Consulta Rápida e histórico clínico no seu Android.
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <Pressable
            onPress={handleDemo}
            disabled={submitting}
            style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Sparkles size={18} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>Entrar no Modo Demonstração</Text>
              </>
            )}
          </Pressable>
          <Text style={[styles.helper, { color: colors.textMuted }]}>
            Teste imediatamente com dados fictícios salvos localmente no celular.
          </Text>

          <View style={[styles.divider, { borderColor: colors.cardBorder }]} />

          {!firebaseReady && (
            <View style={[styles.notice, { backgroundColor: colors.warningSoft }]}>
              <Text style={{ color: colors.warning, fontSize: 12 }}>
                Firebase não configurado em apps/mobile/.env. Use o Modo Demonstração acima ou
                configure suas chaves para sincronizar com a Web.
              </Text>
            </View>
          )}

          {error && (
            <View style={[styles.notice, { backgroundColor: colors.dangerSoft }]}>
              <Text style={{ color: colors.danger, fontSize: 12 }}>{error}</Text>
            </View>
          )}

          {mode === "signup" && (
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Nome completo"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }
              ]}
            />
          )}

          <TextInput
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="E-mail"
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }
            ]}
          />

          <TextInput
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="Senha (mínimo 6 caracteres)"
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }
            ]}
          />

          <Pressable
            onPress={handleEmailSubmit}
            disabled={!firebaseReady || submitting}
            style={[
              styles.secondaryBtn,
              {
                borderColor: colors.inputBorder,
                opacity: !firebaseReady || submitting ? 0.5 : 1
              }
            ]}
          >
            <Text style={{ color: colors.text, fontWeight: "600", fontSize: 14 }}>
              {mode === "login" ? "Entrar com E-mail" : "Criar Conta"}
            </Text>
          </Pressable>

          <Pressable onPress={() => setMode(mode === "login" ? "signup" : "login")}>
            <Text style={{ color: colors.primaryText, textAlign: "center", fontSize: 13, fontWeight: "600" }}>
              {mode === "login" ? "Não tem conta? Criar cadastro" : "Já possui conta? Fazer login"}
            </Text>
          </Pressable>
        </View>

        <View
          style={[
            styles.disclaimer,
            { backgroundColor: colors.card, borderColor: colors.cardBorder }
          ]}
        >
          <ShieldCheck size={16} color={colors.primary} />
          <Text style={{ flex: 1, fontSize: 11, color: colors.textMuted }}>
            {NON_DIAGNOSTIC_DISCLAIMER}
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: "center", padding: 20, gap: 18 },
  brand: { alignItems: "center", gap: 6 },
  logoBox: {
    width: 60,
    height: 60,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center"
  },
  title: { fontSize: 24, fontWeight: "700" },
  subtitle: { fontSize: 13, textAlign: "center" },
  card: { borderWidth: 1, borderRadius: 20, padding: 18, gap: 12 },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14
  },
  primaryBtnText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  secondaryBtn: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1
  },
  helper: { fontSize: 12, textAlign: "center" },
  divider: { borderTopWidth: 1, marginVertical: 4 },
  notice: { borderRadius: 12, padding: 10 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  disclaimer: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12
  }
});
