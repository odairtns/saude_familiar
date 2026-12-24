import path from "node:path";
import { fileURLToPath } from "node:url";
import { evaluateWorkspaceReadiness } from "./readiness-lib.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

const args = new Set(process.argv.slice(2));
const strict = args.has("--strict");
const asJson = args.has("--json");

const report = evaluateWorkspaceReadiness(repoRoot);

if (asJson) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log("=== Saúde Familiar V2 — Verificação de Prontidão ===");
  console.log(`Modo Demonstração pronto: ${report.readyForDemo ? "SIM" : "NÃO"}`);
  console.log(`Pronto para Produção (nuvem): ${report.readyForProduction ? "SIM" : "NÃO"}`);
  console.log(
    `Resumo: ${report.summary.ok} OK | ${report.summary.missing} ausentes | ${report.summary.warning} avisos | ${report.summary.error} erros\n`
  );

  for (const item of report.checks) {
    const tag =
      item.status === "ok"
        ? "[OK]     "
        : item.status === "missing"
          ? "[AUSENTE]"
          : item.status === "warning"
            ? "[AVISO]  "
            : "[ERRO]   ";
    console.log(`${tag} (${item.scope}) ${item.key} — ${item.message}`);
  }
}

if (report.summary.error > 0) {
  process.exit(1);
}
if (strict && !report.readyForProduction) {
  process.exit(1);
}
process.exit(0);
