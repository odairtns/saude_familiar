# Research & Technical Decisions: Fase 3 — Testes Integrados, Prontidão Operacional e Preparo de Publicação Gratuita

**Feature**: `003-fase-3-producao-qualidade` | **Date**: 2026-12-24

## 1. Testes Integrados Determinísticos (Multi-Família, Papéis, LGPD e Regras)

- **Decision**: Implementar `packages/core/tests/integration-security.test.ts` rodando em Vitest sobre `DemoHealthRepository` (múltiplas famílias simultâneas, troca de papéis, expiração/revogação de convites, exportação completa e exclusão em cascata com auditoria) combinado com validação estrutural determinística dos arquivos `firebase/firestore.rules` e `firebase/storage.rules` (verificando isolamento `families/{familyId}`, bloqueio de escrita para `viewer`, proteção de `caregiver` em standby, limite `10 * 1024 * 1024` e MIME types permitidos).
- **Rationale**: Roda em < 2 segundos no Windows e no GitHub Actions sem exigir Java Runtime / Firebase Emulators instalados localmente, garantindo 100% de cobertura dos requisitos `FR-002` e `SC-002` em qualquer máquina.
- **Alternatives considered**: Exigir `@firebase/rules-unit-testing` com Java/Emulator na suíte padrão (rejeitado como obrigatório no CI básico porque quebra em ambientes sem JDK, mas `firebase/firebase.json` já preserva suporte ao Emulator para quem desejar rodar localmente).

## 2. Verificador Automatizado de Prontidão (`scripts/verify-readiness.mjs`)

- **Decision**: Criar `scripts/readiness-lib.mjs` (lógica pura ESM exportada para testes unitários) + `scripts/verify-readiness.mjs` (CLI executável) usando apenas módulos nativos do Node (`node:fs`, `node:path`). O verificador:
  1. Lê `.env` / `.env.local` de `apps/web` e `.env` de `apps/mobile` (ou variáveis do ambiente).
  2. Valida todas as chaves obrigatórias de Firebase Web (`NEXT_PUBLIC_FIREBASE_*`), servidor (`GEMINI_API_KEY`, `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`) e Mobile (`EXPO_PUBLIC_FIREBASE_*`, `EXPO_PUBLIC_API_BASE_URL`).
  3. **Bloqueia vazamento de segredos:** falha imediatamente se `GEMINI_API_KEY` ou `FIREBASE_PRIVATE_KEY` aparecerem em qualquer variável `NEXT_PUBLIC_*` ou `EXPO_PUBLIC_*`.
  4. **Valida URL de produção Mobile:** alerta/falha em modo `--strict` se `EXPO_PUBLIC_API_BASE_URL` apontar para `localhost` ou `http://` em vez de `https://`.
  5. **Nunca imprime valores secretos** na saída (exibe apenas nome da variável e status `OK` / `AUSENTE` / `ERRO`).
- **Rationale**: Zero dependências extras, 100% testável no Vitest e útil tanto antes do deploy manual quanto como etapa de diagnóstico rápido.
- **Alternatives considered**: Script PowerShell exclusivo (rejeitado por não rodar no CI Linux).

## 3. Comando Único `verify:all` e GitHub Actions CI

- **Decision**: Criar `scripts/verify-all.mjs` (orquestrador Node multiplataforma usando `child_process.spawnSync`, funcionando igual no Windows PowerShell e no Linux CI) e `.github/workflows/ci.yml` executando `npm ci`, `typecheck` dos 3 workspaces, `test` dos 3 workspaces, `next build` (`apps/web`) e `expo export --platform android` (`apps/mobile`).
- **Rationale**: Resolve o problema recorrente de diferenças entre PowerShell 5.1 (`;` vs `&&` e `npm.cmd`) e Linux bash no CI, garantindo `SC-001` (< 3 min com um único comando).
- **Alternatives considered**: Encadear comandos apenas em `package.json` com `&&` (menos claro no relatório final de qual portão falhou).

## 4. Assets Visuais Android (`icon.png`, `adaptive-icon.png`, `splash-icon.png`)

- **Decision**: Gerar 3 arquivos PNG válidos e limpos (1024×1024 para `icon.png` e `adaptive-icon.png`, 512×512 para `splash-icon.png`) na paleta oficial da plataforma (`#0D9488` teal primário + branco) em `apps/mobile/assets/` e referenciá-los explicitamente em `apps/mobile/app.json` (`icon`, `splash.image`, `android.adaptiveIcon.foregroundImage`).
- **Rationale**: `eas build --platform android --profile preview` exige assets PNG válidos referenciados em `app.json` para gerar um `.apk` instalável com ícone profissional na tela inicial do celular.
- **Alternatives considered**: Deixar ícone padrão do Expo (rejeitado por baixa clareza visual no celular da família).

## 5. Documentação Operacional em Português (`docs/`)

- **Decision**: Organizar a documentação operacional em 3 guias objetivos e sem jargão excessivo dentro de `docs/`:
  - `docs/DEPLOY_GRATUITO.md`: passo a passo completo para publicar Firebase (Auth, Firestore, Storage com alerta de orçamento R\$ 5,00, rules/indexes), Gemini API, Vercel Hobby e EAS Build `.apk`.
  - `docs/SMOKE_TEST_PRODUCAO.md`: checklist executável pós-publicação cobrindo Web + Android em dispositivo real.
  - `docs/MANUAL_FAMILIA.md`: guia do dia a dia para o administrador familiar (papéis `admin`/`editor`/`viewer`, convites, rotina trimestral de backup JSON, revogação, troca de celular e aviso não-diagnóstico).
- **Rationale**: Separa claramente o README técnico dos guias operacionais usados pelo administrador familiar ao longo dos anos.
