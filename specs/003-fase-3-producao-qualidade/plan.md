# Implementation Plan: Fase 3 — Testes Integrados, Prontidão Operacional e Preparo de Publicação Gratuita

**Branch**: `003-fase-3-producao-qualidade` | **Date**: 2026-12-24 | **Spec**: [spec.md](./spec.md)

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Consolidar a prontidão de produção da plataforma **Saúde Familiar V2** (Web + Android) em camada 100% gratuita através de 4 entregas técnicas verificáveis: (1) **suíte de testes integrados de segurança e ciclo de vida clínico** (isolamento multi-família, bloqueio de escrita para `viewer`, proteção do último `admin`, convites, exportação LGPD, exclusão em cascata e verificação estática das regras `firebase/firestore.rules` e `storage.rules`); (2) **verificador automatizado de prontidão de produção** (`scripts/verify-readiness.mjs` com testes unitários) e **comando único `npm run verify:all`** + **GitHub Actions CI** (`.github/workflows/ci.yml`); (3) **assets visuais Android** (`icon.png`, `adaptive-icon.png`, `splash-icon.png`) integrados ao `apps/mobile/app.json` prontos para EAS Build gratuito; e (4) **documentação operacional completa em `docs/`** (`DEPLOY_GRATUITO.md`, `SMOKE_TEST_PRODUCAO.md` e `MANUAL_FAMILIA.md`).

## Technical Context

**Language/Version**: TypeScript 5.x + Node.js 20+ (scripts ESM `.mjs` sem dependências externas adicionais)

**Primary Dependencies**: Monorepo existente (`@saude-familiar/core`, `@saude-familiar/web`, `@saude-familiar/mobile`), Vitest 3.x, Next.js 15, Expo SDK 58 (`eas.json`), GitHub Actions (`actions/checkout@v4`, `actions/setup-node@v4`)

**Storage**: Sem novas coleções; valida regras de segurança existentes em `firebase/firestore.rules`, `firebase/storage.rules` e `firebase/firestore.indexes.json`

**Testing**: Vitest (`packages/core/tests/integration-security.test.ts` + `packages/core/tests/readiness-verifier.test.ts`) + `tsc --noEmit` + `next build` + `expo export --platform android`

**Target Platform**: CI (GitHub Actions Ubuntu), Windows PowerShell / macOS / Linux para comandos locais, Vercel Hobby (Web), Firebase (Auth/Firestore/Storage) e Expo EAS Build Free Tier (Android `.apk`)

**Project Type**: Hardening, automação de qualidade, empacotamento Android e documentação operacional no monorepo existente

**Performance Goals**: `npm run verify:all` completo em < 3 minutos (`SC-001`); publicação Web em < 30 min (`SC-004`); build e validação do `.apk` em < 20 min (`SC-005`)

**Constraints**: Custo mensal inicial R\$ 0,00; zero segredos expostos em `NEXT_PUBLIC_*` ou `EXPO_PUBLIC_*`; testes 100% determinísticos e offline sem exigir credenciais reais; sem escopo clínico adicional (YAGNI)

**Scale/Scope**: 1 suíte de testes integrados de segurança/regras, 1 CLI de prontidão de ambiente + testes, 1 script unificado `verify:all`, 1 pipeline CI, 3 assets PNG Android + `app.json`, e 3 documentos operacionais em `docs/`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio da Constituição (`v1.0.0`) | Status Pré-Design | Status Pós-Design | Evidência no Plano |
| :--- | :---: | :---: | :--- |
| **I. Privacidade, Segurança Multi-Tenant e LGPD** | PASS | PASS | Testes integrados validam isolamento `families/{familyId}`, bloqueio `viewer`, proteção do último `admin`, limite de 10 MB nas regras de Storage, portabilidade JSON e exclusão em cascata com auditoria; `verify-readiness` bloqueia qualquer segredo vazado em variáveis públicas. |
| **II. Escopo Estritamente Organizacional** | PASS | PASS | `MANUAL_FAMILIA.md` e `SMOKE_TEST_PRODUCAO.md` reforçam explicitamente a natureza estritamente organizacional e a conferência manual obrigatória na extração assistida. |
| **III. Núcleo Compartilhado (Core-First)** | PASS | PASS | Testes integrados rodam sobre `@saude-familiar/core` e validam paridade de contratos usados tanto por `apps/web` quanto por `apps/mobile`. |
| **IV. Padronização de Dados e Integridade Relacional** | PASS | PASS | Suíte integrada exercita o ciclo completo de dados padronizados (profissionais, laboratórios, exames, biomarcadores, medicações, vacinas, consultas, cirurgias, histórico familiar e perinatal). |
| **V. Ergonomia de Consulta Rápida e Interface Acessível** | PASS | PASS | Assets visuais Android (ícone teal `#0D9488`, ícone adaptativo e splash) garantem identidade limpa e reconhecível no celular em consultórios/emergências. |
| **VI. Stack Gratuita Sustentável e YAGNI** | PASS | PASS | CI no GitHub Actions gratuito, scripts em Node puro (0 novas libs), guia detalhado de camada gratuita com alerta de orçamento no Google Cloud Billing, mantendo fora de escopo Google Play paga, iOS, push e SUS/RNDS. |

## Project Structure

### Documentation (this feature)

```text
specs/003-fase-3-producao-qualidade/
├── plan.md                        # Este arquivo (/speckit-plan)
├── research.md                    # Decisões de testes integrados, CLI, CI e assets Android
├── data-model.md                  # Modelo do ReadinessReport (sem novas entidades clínicas)
├── quickstart.md                  # Guia de validação automatizada da Fase 3
├── contracts/
│   └── cli-and-ci-contracts.md    # Contratos de saída/exit code dos scripts e pipeline CI
├── checklists/
│   └── requirements.md            # Checklist de qualidade (16/16 PASS)
└── tasks.md                       # Saída futura de /speckit-tasks
```

### Source Code (repository root)

```text
Saude_Familiar/
├── package.json                               # Novos scripts: verify:readiness, verify:all
├── .github/
│   └── workflows/
│       └── ci.yml                             # CI automatizado (typecheck, testes, build Web e bundle Android)
├── scripts/
│   ├── readiness-lib.mjs                      # Lógica testável de validação de env, vazamento de segredos e URL HTTPS
│   ├── verify-readiness.mjs                   # CLI executável (text/json + exit code 0/1)
│   └── verify-all.mjs                         # Orquestrador único multiplataforma dos portões de qualidade
├── packages/
│   └── core/
│       └── tests/
│           ├── integration-security.test.ts   # Testes integrados: isolamento multi-família, papéis, convites, LGPD e regras Firebase
│           └── readiness-verifier.test.ts     # Testes unitários da lógica de readiness-lib.mjs
├── apps/
│   └── mobile/
│       ├── app.json                           # Vincula icon, adaptiveIcon e splash aos assets PNG
│       └── assets/
│           ├── icon.png                       # Ícone principal 1024x1024 (#0D9488 + cruz/coração estilizado)
│           ├── adaptive-icon.png              # Foreground adaptativo Android 1024x1024
│           └── splash-icon.png                # Imagem central da tela de abertura (splash)
├── docs/
│   ├── DEPLOY_GRATUITO.md                     # Passo a passo completo: Firebase + Vercel + Gemini + EAS APK (R$ 0,00)
│   ├── SMOKE_TEST_PRODUCAO.md                 # Checklist ponta a ponta Web ↔ Android pós-publicação
│   └── MANUAL_FAMILIA.md                      # Manual operacional familiar: papéis, backup JSON, revogação e cota
└── README.md                                  # Links diretos para scripts de verificação e guias em docs/
```

**Structure Decision**: Toda automação de qualidade fica centralizada em `scripts/` e `.github/workflows/ci.yml` sem introduzir dependências pesadas; os testes integrados ampliam `packages/core/tests/`; a identidade visual Android fica em `apps/mobile/assets/`; e a documentação operacional fica organizada em `docs/`.

## Complexity Tracking

Nenhuma violação à Constituição (`v1.0.0`) foi identificada; todas as escolhas seguem YAGNI e custo zero sustentável.
