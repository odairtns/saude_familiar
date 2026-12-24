import fs from "node:fs";
import path from "node:path";

export const WEB_PUBLIC_REQUIRED = [
  "NEXT_PUBLIC_FIREBASE_API_KEY",
  "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
  "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
  "NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET",
  "NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID",
  "NEXT_PUBLIC_FIREBASE_APP_ID"
];

export const WEB_SERVER_REQUIRED = [
  "GEMINI_API_KEY",
  "FIREBASE_PROJECT_ID",
  "FIREBASE_CLIENT_EMAIL",
  "FIREBASE_PRIVATE_KEY"
];

export const MOBILE_PUBLIC_REQUIRED = [
  "EXPO_PUBLIC_FIREBASE_API_KEY",
  "EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN",
  "EXPO_PUBLIC_FIREBASE_PROJECT_ID",
  "EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET",
  "EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID",
  "EXPO_PUBLIC_FIREBASE_APP_ID",
  "EXPO_PUBLIC_API_BASE_URL"
];

const FORBIDDEN_PUBLIC_PATTERNS = [
  "GEMINI_API_KEY",
  "FIREBASE_PRIVATE_KEY",
  "FIREBASE_CLIENT_EMAIL",
  "SERVICE_ACCOUNT"
];

const PLACEHOLDER_MARKERS = ["your_", "seu_", "example", "placeholder", "xxxx", "changeme"];

/**
 * Parseia um arquivo .env simples em um dicionário chave -> valor.
 */
export function parseEnvContent(content) {
  const result = {};
  if (!content) return result;
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    result[key] = value;
  }
  return result;
}

export function loadEnvFileSafe(filePath) {
  try {
    if (!fs.existsSync(filePath)) return {};
    return parseEnvContent(fs.readFileSync(filePath, "utf8"));
  } catch {
    return {};
  }
}

function isNonEmptyRealValue(val) {
  if (!val || typeof val !== "string") return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  return !PLACEHOLDER_MARKERS.some((m) => lower.includes(m));
}

/**
 * Avalia prontidão de produção e segurança sem nunca incluir valores de segredos na saída.
 * @param {object} input
 * @param {Record<string, string>} input.webEnv
 * @param {Record<string, string>} input.mobileEnv
 * @param {string[]} [input.existingAssets]
 */
export function evaluateReadiness({ webEnv = {}, mobileEnv = {}, existingAssets = [] }) {
  /** @type {Array<{scope: string, key: string, status: "ok"|"missing"|"warning"|"error", required: boolean, message: string}>} */
  const checks = [];

  // 1. Verificação de vazamento de segredos em variáveis públicas (CRÍTICO)
  const allPublicKeys = [
    ...Object.keys(webEnv).filter((k) => k.startsWith("NEXT_PUBLIC_")),
    ...Object.keys(mobileEnv).filter((k) => k.startsWith("EXPO_PUBLIC_"))
  ];
  const leakedKeys = allPublicKeys.filter((k) =>
    FORBIDDEN_PUBLIC_PATTERNS.some((pattern) => k.toUpperCase().includes(pattern))
  );
  if (leakedKeys.length > 0) {
    for (const leaked of leakedKeys) {
      checks.push({
        scope: "security",
        key: leaked,
        status: "error",
        required: true,
        message: `Segredo proibido detectado em variável pública (${leaked}). Remova imediatamente do bundle cliente.`
      });
    }
  } else {
    checks.push({
      scope: "security",
      key: "SECRET_LEAK_CHECK",
      status: "ok",
      required: true,
      message: "Nenhuma credencial privada exposta em variáveis NEXT_PUBLIC_* ou EXPO_PUBLIC_*."
    });
  }

  // 2. Variáveis públicas Web (Firebase)
  for (const key of WEB_PUBLIC_REQUIRED) {
    const present = isNonEmptyRealValue(webEnv[key]);
    checks.push({
      scope: "web_public",
      key,
      status: present ? "ok" : "missing",
      required: true,
      message: present ? "Configurada." : "Ausente ou ainda com valor de exemplo."
    });
  }

  // 3. Variáveis de servidor Web (Gemini + Firebase Admin)
  for (const key of WEB_SERVER_REQUIRED) {
    const present = isNonEmptyRealValue(webEnv[key]);
    checks.push({
      scope: "web_server",
      key,
      status: present ? "ok" : "missing",
      required: true,
      message: present ? "Configurada apenas no servidor." : "Ausente (necessária para IA e aceite de convites)."
    });
  }

  // 4. Variáveis públicas Mobile (Expo)
  for (const key of MOBILE_PUBLIC_REQUIRED) {
    const val = mobileEnv[key];
    const present = isNonEmptyRealValue(val);
    if (key === "EXPO_PUBLIC_API_BASE_URL" && present) {
      const trimmed = val.trim();
      if (!trimmed.startsWith("https://") || trimmed.includes("localhost") || trimmed.includes("127.0.0.1")) {
        checks.push({
          scope: "mobile_public",
          key,
          status: "warning",
          required: true,
          message: "URL configurada aponta para endereço local ou HTTP; em produção use HTTPS público da Vercel."
        });
        continue;
      }
    }
    checks.push({
      scope: "mobile_public",
      key,
      status: present ? "ok" : "missing",
      required: true,
      message: present ? "Configurada." : "Ausente (necessária para APK conectado à nuvem)."
    });
  }

  // 5. Assets obrigatórios do APK Android
  const requiredAssets = ["icon.png", "adaptive-icon.png", "splash-icon.png"];
  for (const asset of requiredAssets) {
    const found = existingAssets.includes(asset);
    checks.push({
      scope: "mobile_assets",
      key: `apps/mobile/assets/${asset}`,
      status: found ? "ok" : "error",
      required: true,
      message: found ? "Asset PNG presente." : "Asset PNG obrigatório ausente para empacotamento Android."
    });
  }

  const summary = {
    ok: checks.filter((c) => c.status === "ok").length,
    missing: checks.filter((c) => c.status === "missing").length,
    warning: checks.filter((c) => c.status === "warning").length,
    error: checks.filter((c) => c.status === "error").length
  };

  const hasSecurityOrAssetError = checks.some((c) => c.status === "error");
  const hasMissingRequired = checks.some((c) => c.required && c.status === "missing");
  const hasBlockingWarning = checks.some(
    (c) => c.key === "EXPO_PUBLIC_API_BASE_URL" && c.status === "warning"
  );

  return {
    readyForProduction: !hasSecurityOrAssetError && !hasMissingRequired && !hasBlockingWarning,
    readyForDemo: !hasSecurityOrAssetError,
    checkedAt: new Date().toISOString(),
    checks,
    summary
  };
}

export function evaluateWorkspaceReadiness(repoRoot) {
  const webEnv = {
    ...loadEnvFileSafe(path.join(repoRoot, "apps", "web", ".env")),
    ...loadEnvFileSafe(path.join(repoRoot, "apps", "web", ".env.local")),
    ...Object.fromEntries(
      Object.entries(process.env).filter(
        ([k]) =>
          k.startsWith("NEXT_PUBLIC_") ||
          WEB_SERVER_REQUIRED.includes(k)
      )
    )
  };
  const mobileEnv = {
    ...loadEnvFileSafe(path.join(repoRoot, "apps", "mobile", ".env")),
    ...loadEnvFileSafe(path.join(repoRoot, "apps", "mobile", ".env.local")),
    ...Object.fromEntries(
      Object.entries(process.env).filter(([k]) => k.startsWith("EXPO_PUBLIC_"))
    )
  };
  const assetsDir = path.join(repoRoot, "apps", "mobile", "assets");
  const existingAssets = fs.existsSync(assetsDir) ? fs.readdirSync(assetsDir) : [];
  return evaluateReadiness({ webEnv, mobileEnv, existingAssets });
}
