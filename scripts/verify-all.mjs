import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const isWin = process.platform === "win32";
const npmBin = isWin ? "npm.cmd" : "npm";
const npxBin = isWin ? "npx.cmd" : "npx";
const nodeBin = "node";

const tmpExportDir = path.join(repoRoot, "apps", "mobile", ".expo-verify-bundle");

const steps = [
  {
    name: "core:typecheck",
    cmd: npmBin,
    args: ["--workspace=@saude-familiar/core", "run", "typecheck"],
    cwd: repoRoot
  },
  {
    name: "core:test",
    cmd: npmBin,
    args: ["--workspace=@saude-familiar/core", "test"],
    cwd: repoRoot
  },
  {
    name: "web:test",
    cmd: npmBin,
    args: ["--workspace=@saude-familiar/web", "test"],
    cwd: repoRoot
  },
  {
    name: "mobile:typecheck",
    cmd: npmBin,
    args: ["--workspace=@saude-familiar/mobile", "run", "typecheck"],
    cwd: repoRoot
  },
  {
    name: "mobile:test",
    cmd: npmBin,
    args: ["--workspace=@saude-familiar/mobile", "test"],
    cwd: repoRoot
  },
  {
    name: "readiness:security",
    cmd: nodeBin,
    args: [path.join(repoRoot, "scripts", "verify-readiness.mjs")],
    cwd: repoRoot
  },
  {
    name: "web:build",
    cmd: npmBin,
    args: ["--workspace=@saude-familiar/web", "run", "build"],
    cwd: repoRoot
  },
  {
    name: "mobile:bundle",
    cmd: npxBin,
    args: ["expo", "export", "--platform", "android", "--output-dir", ".expo-verify-bundle"],
    cwd: path.join(repoRoot, "apps", "mobile"),
    cleanup: () => {
      if (fs.existsSync(tmpExportDir)) {
        fs.rmSync(tmpExportDir, { recursive: true, force: true });
      }
    }
  }
];

const results = [];
const totalStart = Date.now();
let failed = false;

for (const step of steps) {
  console.log(`\n>>> [${step.name}] iniciando...`);
  const start = Date.now();
  const res = spawnSync(step.cmd, step.args, {
    cwd: step.cwd,
    stdio: "inherit",
    shell: isWin
  });
  const elapsedSec = ((Date.now() - start) / 1000).toFixed(1);
  if (step.cleanup) {
    step.cleanup();
  }
  const ok = res.status === 0;
  results.push({ name: step.name, ok, elapsedSec });
  if (!ok) {
    failed = true;
    break;
  }
}

console.log("\n=== Resumo da Verificação Integrada (Saúde Familiar V2) ===");
for (const r of results) {
  console.log(`${r.ok ? "[PASS]" : "[FAIL]"} ${r.name.padEnd(20)} (${r.elapsedSec}s)`);
}
console.log(`Tempo total: ${((Date.now() - totalStart) / 1000).toFixed(1)}s`);

process.exit(failed ? 1 : 0);
