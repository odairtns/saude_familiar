import { describe, expect, it } from "vitest";
import { evaluateReadiness, parseEnvContent } from "../../../scripts/readiness-lib.mjs";

const COMPLETE_WEB_ENV = {
  NEXT_PUBLIC_FIREBASE_API_KEY: "AIzaRealKey123",
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "saude-familiar.firebaseapp.com",
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: "saude-familiar",
  NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: "saude-familiar.appspot.com",
  NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: "1234567890",
  NEXT_PUBLIC_FIREBASE_APP_ID: "1:1234567890:web:abcdef",
  GEMINI_API_KEY: "AIzaGeminiServerOnly",
  FIREBASE_PROJECT_ID: "saude-familiar",
  FIREBASE_CLIENT_EMAIL: "firebase-adminsdk@saude-familiar.iam.gserviceaccount.com",
  FIREBASE_PRIVATE_KEY: "-----BEGIN PRIVATE KEY-----\\nabc\\n-----END PRIVATE KEY-----"
};

const COMPLETE_MOBILE_ENV = {
  EXPO_PUBLIC_FIREBASE_API_KEY: "AIzaRealKey123",
  EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN: "saude-familiar.firebaseapp.com",
  EXPO_PUBLIC_FIREBASE_PROJECT_ID: "saude-familiar",
  EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET: "saude-familiar.appspot.com",
  EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: "1234567890",
  EXPO_PUBLIC_FIREBASE_APP_ID: "1:1234567890:android:abcdef",
  EXPO_PUBLIC_API_BASE_URL: "https://saude-familiar.vercel.app"
};

const ALL_ASSETS = ["icon.png", "adaptive-icon.png", "splash-icon.png"];

describe("Fase 3 — Verificador de Prontidão de Produção (scripts/readiness-lib.mjs)", () => {
  it("aprova prontidão de produção quando todas as variáveis e assets estão válidos", () => {
    const report = evaluateReadiness({
      webEnv: COMPLETE_WEB_ENV,
      mobileEnv: COMPLETE_MOBILE_ENV,
      existingAssets: ALL_ASSETS
    });

    expect(report.readyForProduction).toBe(true);
    expect(report.readyForDemo).toBe(true);
    expect(report.summary.error).toBe(0);
    expect(report.summary.missing).toBe(0);
    expect(report.summary.warning).toBe(0);
  });

  it("bloqueia vazamento de credencial privada em variável NEXT_PUBLIC_* ou EXPO_PUBLIC_*", () => {
    const report = evaluateReadiness({
      webEnv: { ...COMPLETE_WEB_ENV, NEXT_PUBLIC_GEMINI_API_KEY: "vazou" },
      mobileEnv: COMPLETE_MOBILE_ENV,
      existingAssets: ALL_ASSETS
    });

    expect(report.readyForProduction).toBe(false);
    expect(report.readyForDemo).toBe(false);
    expect(report.summary.error).toBeGreaterThan(0);
    expect(
      report.checks.some((c) => c.scope === "security" && c.key === "NEXT_PUBLIC_GEMINI_API_KEY")
    ).toBe(true);
    // Garante que o valor do segredo nunca aparece na saída
    expect(JSON.stringify(report)).not.toContain("vazou");
  });

  it("sinaliza aviso bloqueante quando EXPO_PUBLIC_API_BASE_URL aponta para localhost", () => {
    const report = evaluateReadiness({
      webEnv: COMPLETE_WEB_ENV,
      mobileEnv: { ...COMPLETE_MOBILE_ENV, EXPO_PUBLIC_API_BASE_URL: "http://localhost:3000" },
      existingAssets: ALL_ASSETS
    });

    expect(report.readyForProduction).toBe(false);
    expect(report.summary.warning).toBe(1);
  });

  it("identifica variáveis ausentes ou com placeholders e parseia arquivos .env", () => {
    const parsed = parseEnvContent('# comment\nGEMINI_API_KEY="abc"\nEMPTY=\n');
    expect(parsed.GEMINI_API_KEY).toBe("abc");
    expect(parsed.EMPTY).toBe("");

    const report = evaluateReadiness({
      webEnv: { GEMINI_API_KEY: "your_gemini_key_here" },
      mobileEnv: {},
      existingAssets: ALL_ASSETS
    });

    expect(report.readyForDemo).toBe(true);
    expect(report.readyForProduction).toBe(false);
    expect(report.summary.missing).toBeGreaterThan(10);
  });
});
