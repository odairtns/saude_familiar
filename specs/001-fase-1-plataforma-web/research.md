# Research & Architectural Decisions: Fase 1 — Plataforma Web Completa e Núcleo de Saúde Familiar

**Feature**: `001-fase-1-plataforma-web` | **Date**: 2026-12-22

## 1. Estrutura do Monorepo (`npm workspaces`)

- **Decision**: Adotar monorepo TypeScript usando **npm workspaces** nativo do Node.js (`v26.x`), organizando `packages/core`, `apps/web`, `firebase/` e preparando o slot `apps/mobile` para a Fase 2.
- **Rationale**: `npm` já vem instalado no ambiente Windows do projeto (invocado via `npm.cmd` devido à política de execução do PowerShell), eliminando dependências globais adicionais (`pnpm`/`yarn`) e permitindo compartilhamento direto de `@saude-familiar/core` entre Next.js (Web) e Expo (Android na Fase 2).
- **Alternatives considered**:
  - `pnpm` workspaces / Turborepo: excelente cache em times grandes, mas adiciona ferramenta global extra desnecessária para 2–3 pacotes nesta etapa.
  - Repositórios separados para Web e Android: rejeitado porque causou divergência e atraso do app Android na V1.

## 2. Backend, Banco de Dados e Storage (Sem Hibernação)

- **Decision**: **Firebase Auth** (Google Sign-In + E-mail/Senha) + **Cloud Firestore** (com cache persistente offline habilitado no cliente) + **Firebase Storage** (bucket privado por família no plano Blaze com cota gratuita de 5 GB/mês e alerta de orçamento).
- **Rationale**: Resolve definitivamente a dor do Supabase Free Tier (pausa automática após 7 dias de inatividade), entrega persistência offline nativa em Web e Android, e permite isolamento multi-tenant robusto sob `families/{familyId}/...` via Security Rules declarativas.
- **Alternatives considered**:
  - Supabase Free Tier + cron keep-alive: frágil e depende de contorno externo.
  - Neon PostgreSQL + Cloudflare R2: ótima alternativa SQL, porém exige construir toda uma camada de API REST/CRUD própria e sincronização offline manual para o Android.
  - Local-First SQLite + Google Drive: dificulta compartilhamento multiusuário em tempo real entre responsáveis do mesmo núcleo.

## 3. Framework Web e Ponte Segura de Servidor

- **Decision**: **Next.js (App Router)** com **TypeScript estrito**, **Tailwind CSS**, **lucide-react** e **Recharts**, hospedado gratuitamente na **Vercel (Hobby)**.
- **Rationale**: Além de entregar uma interface Web Desktop/responsiva moderna com tema claro/escuro, as **API Routes** do Next.js atuam como camada segura de servidor para (1) chamar a Gemini API sem expor a chave no cliente e (2) aceitar convites familiares via `firebase-admin` — atendendo tanto a Web (Fase 1) quanto o App Android (Fase 2) via `Authorization: Bearer <Firebase ID Token>`.
- **Alternatives considered**:
  - React + Vite + Firebase Cloud Functions: exigiriam ativar Cloud Functions e manter deploy separado para 2 rotas simples de API.

## 4. Extração Assistida de PDFs de Exames (Gemini API)

- **Decision**: Utilizar o SDK oficial `@google/genai` com o modelo **Gemini 2.5 Flash** (camada gratuita via Google AI Studio) em `POST /api/exams/extract`, usando leitura multimodal nativa de PDF e saída JSON estruturada (`responseMimeType: "application/json"` + `responseSchema`), seguida de normalização determinística contra `biomarkerCatalog` em `packages/core` e tela obrigatória de revisão manual.
- **Rationale**: Lê PDFs laboratoriais brasileiros nativamente (inclusive layouts em tabela), custa R\$ 0,00 dentro da cota gratuita familiar, mantém o fluxo 100% manual como alternativa completa e permite migrar para tier pago/Vertex AI (zero-retention) apenas trocando credenciais de ambiente.
- **Alternatives considered**:
  - OCR local (`tesseract.js` / `pdf.js`): alta taxa de erro em tabelas complexas de laboratórios variados e exigiria heurísticas frágeis por laboratório.
  - Entrada exclusivamente manual: aumenta fricção no cadastro de exames recorrentes com 10+ biomarcadores.

## 5. Geração de Dossiê Clínico em PDF

- **Decision**: Gerar o **Dossiê Clínico em PDF** no cliente usando **jsPDF** (com layout tipográfico limpo, cabeçalho clínico, tabelas organizadas e respeito ao flag `showPerinatalInSummary` + seção agrupada de Histórico Familiar), combinado com uma visualização prévia limpa na tela `/dossie`.
- **Rationale**: Garante download imediato do arquivo `.pdf` em 1 clique (< 10s, `SC-005`), sem depender de servidor headless (Puppeteer) que encarece ou falha em funções serverless gratuitas, e funciona identicamente no Modo Demonstração e offline.
- **Alternatives considered**:
  - Apenas `window.print()`: experiência inconsistente entre navegadores e exige configuração manual de margens/cabeçalhos pelo usuário.
  - Puppeteer/Playwright no servidor: excede limites de memória/tamanho da Vercel Hobby.

## 6. Padrão de Repositório Dual (Firebase + Modo Demonstração)

- **Decision**: Definir a interface `HealthDataRepository` em `packages/core` com duas implementações: `FirebaseHealthRepository` (produção/emulators) e `DemoHealthRepository` (estado persistido em `localStorage` com dados fictícios não sensíveis de uma família de exemplo contendo 1 adulto e 1 criança com dados gestacionais/perinatais).
- **Rationale**: Permite testar 100% da plataforma em menos de 10 segundos sem nenhuma credencial externa (`SC-002`), simplifica testes automatizados e garante que a UI nunca acople diretamente ao SDK do Firestore.
- **Alternatives considered**:
  - Mocks parciais espalhados por componentes: quebra paridade entre demonstração e produção e dificulta manutenção.

## 7. Estratégia de Testes

- **Decision**: **Vitest** para testes unitários e de contrato em `packages/core` (schemas Zod, catálogos, normalizador de biomarcadores, cálculo de fora da faixa, cópia de histórico familiar, exportação JSON LGPD) e em `apps/web` (rotas de API e lógica de domínio), complementado por verificação de tipos (`tsc --noEmit`) e build de produção (`next build`).
- **Rationale**: Execução rápida em Node.js 26 no Windows sem overhead pesado, alinhada aos Quality Gates da Constituição.
- **Alternatives considered**:
  - Jest: configuração mais verbosa com ESM/TypeScript moderno em monorepos.
