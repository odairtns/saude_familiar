import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { useRouter } from "expo-router";
import { Eye, EyeOff, HeartPulse, ShieldCheck, Sparkles } from "lucide-react-native";
import { NON_DIAGNOSTIC_DISCLAIMER, mapFirebaseAuthError } from "@saude-familiar/core";
import { useMobileApp } from "@/lib/mobile-context";

const WEB_BASE = (
  process.env.EXPO_PUBLIC_API_BASE_URL || "https://saudefamiliarprd.vercel.app"
).replace(/\/$/, "");

export default function LoginScreen() {
  const router = useRouter();
  const {
    user,
    colors,
    firebaseReady,
    enterDemoMode,
    signInWithEmail,
    signUpWithEmail,
    resetPassword
  } = useMobileApp();

  const [mode, setMode] = useState<"login" | "signup" | "reset">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      router.replace("/(tabs)");
    }
  }, [user, router]);

  function switchMode(next: "login" | "signup" | "reset") {
    setMode(next);
    setError(null);
    setInfo(null);
  }

  async function handleDemo() {
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      await enterDemoMode();
      router.replace("/(tabs)");
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEmailSubmit() {
    if (!email.trim()) {
      setError("Informe um endereço de e-mail válido.");
      return;
    }
    if (mode !== "reset" && password.length < 6) {
      setError("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      if (mode === "reset") {
        await resetPassword(email.trim());
        setInfo("Se houver conta para este e-mail, enviamos um link de redefinição de senha.");
        return;
      }
      if (mode === "signup") {
        await signUpWithEmail(name.trim(), email.trim(), password);
      } else {
        await signInWithEmail(email.trim(), password);
      }
      router.replace("/(tabs)");
    } catch (err) {
      setError(mapFirebaseAuthError(err));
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
            <HeartPulse size={30} color="#FFFFFF" />
          </View>
          <Text style={[styles.title, { color: colors.text }]}>Saúde Familiar</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            Histórico clínico organizado e Modo Consulta Rápida para você e sua família.
          </Text>
          <View style={styles.badgesRow}>
            {["Núcleos isolados", "Leitor / Editor", "Trilha de Auditoria"].map((label) => (
              <View key={label} style={[styles.trustBadge, { backgroundColor: colors.primarySoft }]}>
                <Text style={{ fontSize: 11, fontWeight: "600", color: colors.primaryText }}>
                  {label}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          {!firebaseReady && (
            <View style={[styles.notice, { backgroundColor: colors.warningSoft }]}>
              <Text style={{ color: colors.warning, fontSize: 12 }}>
                Firebase não configurado em apps/mobile/.env. Use o Modo Demonstração abaixo ou
                configure suas chaves para sincronizar com a Web.
              </Text>
            </View>
          )}

          {error && (
            <View style={[styles.notice, { backgroundColor: colors.dangerSoft }]}>
              <Text style={{ color: colors.danger, fontSize: 12 }}>{error}</Text>
            </View>
          )}

          {info && (
            <View style={[styles.notice, { backgroundColor: colors.primarySoft }]}>
              <Text style={{ color: colors.primaryText, fontSize: 12 }}>{info}</Text>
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

          {mode !== "reset" && (
            <View style={styles.passwordWrap}>
              <TextInput
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                placeholder="Senha (mínimo 6 caracteres)"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.input,
                  {
                    paddingRight: 44,
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                    color: colors.text
                  }
                ]}
              />
              <Pressable
                onPress={() => setShowPassword((v) => !v)}
                accessibilityLabel={showPassword ? "Ocultar senha" : "Mostrar senha"}
                style={styles.eyeBtn}
              >
                {showPassword ? (
                  <EyeOff size={18} color={colors.textMuted} />
                ) : (
                  <Eye size={18} color={colors.textMuted} />
                )}
              </Pressable>
            </View>
          )}

          {mode === "login" && (
            <Pressable onPress={() => switchMode("reset")} style={{ alignSelf: "flex-end" }}>
              <Text style={{ color: colors.primaryText, fontSize: 12, fontWeight: "600" }}>
                Esqueci minha senha
              </Text>
            </Pressable>
          )}

          <Pressable
            onPress={handleEmailSubmit}
            disabled={!firebaseReady || submitting}
            style={[
              styles.primaryBtn,
              {
                backgroundColor: colors.primary,
                opacity: !firebaseReady || submitting ? 0.5 : 1
              }
            ]}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryBtnText}>
                {mode === "login"
                  ? "Entrar com E-mail"
                  : mode === "signup"
                    ? "Criar Conta"
                    : "Enviar link de recuperação"}
              </Text>
            )}
          </Pressable>

          <Pressable
            onPress={() => switchMode(mode === "login" ? "signup" : "login")}
            style={[
              styles.signupSwitchBtn,
              { backgroundColor: colors.primarySoft, borderColor: colors.primary }
            ]}
          >
            <Text style={{ color: colors.primaryText, textAlign: "center", fontSize: 13, fontWeight: "700" }}>
              {mode === "login"
                ? "Ainda não tem conta? Criar cadastro gratuito"
                : "Já possui conta? Fazer login"}
            </Text>
          </Pressable>

          <View style={[styles.divider, { borderColor: colors.cardBorder }]} />

          <Pressable
            onPress={handleDemo}
            disabled={submitting}
            style={[styles.secondaryBtn, { borderColor: colors.primary }]}
          >
            <Sparkles size={16} color={colors.primary} />
            <Text style={{ color: colors.primaryText, fontWeight: "700", fontSize: 14 }}>
              Entrar no Modo Demonstração
            </Text>
          </Pressable>
          <Text style={[styles.helper, { color: colors.textMuted }]}>
            Explore com dados fictícios sem precisar cadastrar conta.
          </Text>

          <View style={styles.legalRow}>
            <Pressable onPress={() => void Linking.openURL(`${WEB_BASE}/termos`)}>
              <Text style={{ color: colors.primaryText, fontSize: 12, fontWeight: "600" }}>
                Termos de Uso
              </Text>
            </Pressable>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>•</Text>
            <Pressable onPress={() => void Linking.openURL(`${WEB_BASE}/privacidade-politica`)}>
              <Text style={{ color: colors.primaryText, fontSize: 12, fontWeight: "600" }}>
                Política de Privacidade (LGPD)
              </Text>
            </Pressable>
          </View>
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
  container: { flexGrow: 1, justifyContent: "center", padding: 18, gap: 14 },
  brand: { alignItems: "center", gap: 6 },
  logoBox: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center"
  },
  title: { fontSize: 23, fontWeight: "700" },
  subtitle: { fontSize: 13, textAlign: "center" },
  badgesRow: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 6, marginTop: 2 },
  trustBadge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  card: { borderWidth: 1, borderRadius: 20, padding: 16, gap: 11 },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    borderRadius: 14
  },
  primaryBtnText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  signupSwitchBtn: {
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12
  },
  secondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1
  },
  helper: { fontSize: 12, textAlign: "center" },
  divider: { borderTopWidth: 1, marginVertical: 2 },
  notice: { borderRadius: 12, padding: 10 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  passwordWrap: { position: "relative", justifyContent: "center" },
  eyeBtn: { position: "absolute", right: 12, padding: 4 },
  legalRow: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 8, marginTop: 2 },
  disclaimer: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12
  }
});
