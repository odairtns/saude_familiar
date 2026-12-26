# Saúde Familiar V2

Plataforma organizacional para acompanhamento pessoal e familiar de histórico de saúde, construída em **Monorepo TypeScript (`npm workspaces`)** com **Firebase (Auth + Firestore + Storage)**, **Next.js (App Router)** e extração assistida de exames via **Gemini API**.

> **Aviso importante:** Este software é estritamente organizacional. Ele não realiza diagnóstico médico, não interpreta exames clinicamente e não substitui orientação de profissionais de saúde.

## Arquitetura (Stack Gratuita sem Hibernação)

- `packages/core` (`@saude-familiar/core`): schemas Zod das 14 entidades, catálogos pré-preenchidos (`BLOOD_TYPES`, especialidades médicas e terapêuticas, tipos de exame, laboratórios sugeridos, histórico familiar), normalizador de biomarcadores, interface `HealthDataRepository`, `DemoHealthRepository` e `FirebaseHealthRepository`.
- `apps/web` (`@saude-familiar/web`): aplicação Next.js responsiva (tema claro padrão + modo escuro), Dashboard **Modo Consulta Rápida**, menu Desktop (4 grupos / 13 itens), barra Mobile (5 itens com *Dossiê* em destaque), botão `+` exclusivo do Dashboard (4 atalhos), Upload em Lote (até 10 PDFs), gráficos de evolução (Recharts com linhas tracejadas `Mín`/`Máx`), Dossiê Clínico em PDF (`jsPDF`) e rotas seguras `/api/exams/extract`, `/api/vaccines/extract` e `/api/families/invite/accept`.
- `apps/mobile` (`@saude-familiar/mobile`): aplicativo Android nativo em **React Native + Expo + Expo Router** consumindo `@saude-familiar/core`, com persistência offline, selo clicável de status de sincronização (*Sincronizado*, *Sincronizando*, *Offline*, *Modo Demo*), barra inferior de 5 itens, captura por câmera/PDF, gráfico SVG de biomarcadores e compartilhamento nativo de Dossiê PDF (`expo-print` + `expo-sharing`).
- `firebase/`: `firestore.rules`, `storage.rules`, `firestore.indexes.json` e `firebase.json` (com suporte a Emulators).

## Execução Local (Modo Demonstração — Zero Credenciais)

Pré-requisitos: **Node.js 20+**. No Windows PowerShell, use `npm.cmd`.

### Plataforma Web (Fase 1)
```powershell
npm.cmd install
npm.cmd --workspace=@saude-familiar/web run dev
```

Acesse `http://localhost:3000` e clique em **Entrar no Modo Demonstração** para explorar imediatamente com dados fictícios não sensíveis salvos no `localStorage`.

### Aplicativo Android Expo (Fase 2)
```powershell
npm.cmd --workspace=@saude-familiar/mobile run start
```
Escaneie o QR Code no aplicativo **Expo Go** (Android) ou pressione `a` para abrir no **Android Emulator**, e toque em **Entrar no Modo Demonstração**.

Para gerar um **APK Android instalável** gratuitamente via EAS Build:
```powershell
cd apps/mobile
npx.cmd eas-cli build --platform android --profile preview
```

## Testes, Verificação Integrada e Build

```powershell
# Comando único com os 8 portões de qualidade (typecheck, testes, segurança, build Web e bundle Android)
npm.cmd run verify:all

# Diagnóstico de prontidão de variáveis e segurança (use --strict antes do deploy real)
npm.cmd run verify:readiness
```

## Documentação Funcional e Operacional

- **[Visão Geral Funcional do Aplicativo (Não Técnico)](./docs/VISAO_GERAL.md)** — resumo completo das funcionalidades para familiares e usuários finais.
- [Guia de Publicação Gratuita (Firebase + Gemini + Vercel + EAS APK)](./docs/DEPLOY_GRATUITO.md)
- [Checklist de Smoke Test em Produção (Web + Android)](./docs/SMOKE_TEST_PRODUCAO.md)
- [Manual Operacional da Família (Papéis, Backup JSON e Continuidade)](./docs/MANUAL_FAMILIA.md)

## Configuração de Produção Gratuita (Firebase + Vercel + Gemini)

1. **Firebase (Auth + Firestore + Storage):**
   - Crie um projeto no [Firebase Console](https://console.firebase.google.com).
   - Ative **Authentication** (Google e E-mail/Senha) e **Cloud Firestore**.
   - Para **Firebase Storage** (cota gratuita de 5 GB/mês), ative o plano Blaze e configure um alerta de orçamento (ex.: R\$ 5,00) no Google Cloud Billing.
   - Publique as regras de `firebase/firestore.rules` e `firebase/storage.rules`.
2. **Gemini API (Extração Assistida de PDFs):**
   - Gere uma chave gratuita em [Google AI Studio](https://aistudio.google.com/) e configure `GEMINI_API_KEY` apenas nas variáveis de ambiente do servidor (nunca com `NEXT_PUBLIC_`).
3. **Vercel (Hobby — Gratuito):**
   - Conecte este repositório na Vercel apontando o *Root Directory* para `apps/web` e configure as variáveis listadas em `apps/web/.env.example`.
