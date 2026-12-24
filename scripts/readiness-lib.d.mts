export interface ReadinessCheckItem {
  scope: "web_public" | "web_server" | "mobile_public" | "mobile_assets" | "security";
  key: string;
  status: "ok" | "missing" | "warning" | "error";
  required: boolean;
  message: string;
}

export interface ReadinessReport {
  readyForProduction: boolean;
  readyForDemo: boolean;
  checkedAt: string;
  checks: ReadinessCheckItem[];
  summary: {
    ok: number;
    missing: number;
    warning: number;
    error: number;
  };
}

export declare function parseEnvContent(content: string): Record<string, string>;
export declare function loadEnvFileSafe(filePath: string): Record<string, string>;
export declare function evaluateReadiness(input: {
  webEnv?: Record<string, string>;
  mobileEnv?: Record<string, string>;
  existingAssets?: string[];
}): ReadinessReport;
export declare function evaluateWorkspaceReadiness(repoRoot: string): ReadinessReport;
