# Saúde Familiar V2

Plataforma organizacional para acompanhamento pessoal e familiar de histórico de saúde, construída em **Monorepo TypeScript (`npm workspaces`)** com **Firebase (Auth + Firestore + Storage)**, **Next.js (App Router)** e extração assistida de exames via **Gemini API**.

> **Aviso importante:** Este software é estritamente organizacional. Ele não realiza diagnóstico médico, não interpreta exames clinicamente e não substitui orientação de profissionais de saúde.

## Arquitetura (Stack Gratuita sem Hibernação)

- `packages/core` (`@saude-familiar/core`): schemas Zod das 14 entidades, catálogos pré-preenchidos (`BLOOD_TYPES`, especialidades médicas e terapêuticas, tipos de exame, laboratórios sugeridos, histórico familiar), normalizador de biomarcadores, interface `HealthDataRepository`, `DemoHealthRepository` e `FirebaseHealthRepository`.
- `apps/web` (`@saude-familiar/web`): aplicação Next.js responsiva (tema claro padrão + modo escuro), Dashboard **Modo Consulta Rápida**, menu Desktop (4 grupos / 12 itens), barra Mobile (5 itens com *Dossiê* em destaque), botão `+` (4 atalhos), Upload em Lote (até 10 PDFs), gráficos de evolução (Recharts), Dossiê Clínico em PDF (`jsPDF`) e rotas seguras `/api/exams/extract` e `/api/families/invite/accept`.
- `firebase/`: `firestore.rules`, `storage.rules`, `firestore.indexes.json` e `firebase.json` (com suporte a Emulators).

## Execução Local (Modo Demonstração — Zero Credenciais)

Pré-requisitos: **Node.js 20+**. No Windows PowerShell, use `npm.cmd`.

```powershell
npm.cmd install
npm.cmd --workspace=@saude-familiar/web run dev
```

Acesse `http://localhost:3000` e clique em **Entrar no Modo Demonstração** para explorar imediatamente com dados fictícios não sensíveis salvos no `localStorage`.

## Testes e Build

```powershell
npm.cmd --workspace=@saude-familiar/core test
npm.cmd --workspace=@saude-familiar/web test
npm.cmd --workspace=@saude-familiar/web run build
```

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
