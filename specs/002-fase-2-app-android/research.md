# Research & Architectural Decisions: Fase 2 — Aplicativo Móvel Android Integrado

**Feature**: `002-fase-2-app-android` | **Date**: 2026-12-24

## 1. Framework Mobile e Compartilhamento no Monorepo

- **Decision**: **React Native com Expo (SDK 52)** e **Expo Router** em `apps/mobile`, integrado ao monorepo `npm workspaces` já existente e consumindo `@saude-familiar/core` diretamente via configuração do `metro.config.js` (`watchFolders` apontando para a raiz do monorepo e resolução de extensões `.js` → `.ts`).
- **Rationale**: Mantém 100% da equipe e do código em TypeScript estrito, reutiliza exatamente os mesmos schemas Zod, catálogos pré-preenchidos, normalizador de biomarcadores, `HealthDataRepository` e seed de demonstração da Fase 1 sem duplicar lógica de negócio (Princípio III da Constituição), além de permitir testes rápidos no **Expo Go** e geração gratuita de APK via **EAS Build (Free Tier)**.
- **Alternatives considered**:
  - Kotlin / Jetpack Compose nativo: rejeitado porque duplicaria toda a lógica de domínio e foi a causa da divergência da V1.
  - Capacitor wrapper da Web: oferece experiência menos nativa em câmera, compartilhamento e offline-first.

## 2. Persistência Offline e Visibilidade de Sincronização (`FR-002`, `FR-002a`)

- **Decision**: Combinar **Firebase JS SDK** (`firebase/auth` com persistência via `@react-native-async-storage/async-storage`, `firebase/firestore` e `firebase/storage`) com uma camada leve de **cache offline + rastreador de estado de sincronização** (`MobileSyncState` + `@react-native-community/netinfo`) na interface de `apps/mobile`.
- **Rationale**: O Firebase JS SDK funciona tanto no **Expo Go** quanto em builds standalone (sem exigir prebuild nativo imediato), enquanto o cache local em `AsyncStorage` + `NetInfo` garante leitura instantânea em modo avião (`SC-003`) e alimenta com precisão o selo clicável no cabeçalho (*Sincronizado*, *Sincronizando*, *Offline*, *Modo Demo*), o horário da última sincronização, a contagem de pendências e o botão **"Sincronizar agora"** (`FR-002a`).
- **Alternatives considered**:
  - `@react-native-firebase` (módulos nativos): exige Dev Client customizado e não roda no Expo Go, aumentando a fricção para validação rápida no dispositivo.

## 3. Captura de Documentos, Fotos e Reuso das APIs da Fase 1

- **Decision**: Usar **`expo-document-picker`** (seleção de PDFs/imagens) e **`expo-image-picker`** (câmera e galeria para laudos e carteirinha de vacinação), enviando `multipart/form-data` com cabeçalho `Authorization: Bearer <Firebase ID Token>` para as rotas seguras já existentes na Fase 1 (`EXPO_PUBLIC_API_BASE_URL` → `/api/exams/extract`, `/api/vaccines/extract` e `/api/families/invite/accept`).
- **Rationale**: Zero duplicação de backend, zero exposição de `GEMINI_API_KEY` ou credenciais Firebase Admin no APK Android (Restrição de Segurança da Constituição) e custo R\$ 0,00 na Vercel Hobby.

## 4. Gráficos de Biomarcadores no Android (`FR-008`)

- **Decision**: Implementar o componente `MobileBiomarkerChart` usando **`react-native-svg`** puro (linha temporal, faixa verde sombreada `refMin`..`refMax`, linhas horizontais tracejadas `Mín` e `Máx` com rótulos, pontos vermelhos fora da faixa e eixo Y englobando os limites).
- **Rationale**: `react-native-svg` é nativamente suportado no Expo Go e em builds Android, é ultra-leve, não sofre incompatibilidades de versão com React Native/Reanimated e garante paridade visual exata com o gráfico validado na Fase 1.
- **Alternatives considered**:
  - `victory-native` / `react-native-gifted-charts`: dependências mais pesadas que frequentemente exigem Skia ou ajustes extras de peer dependencies no Expo.

## 5. Dossiê PDF e Exportação LGPD Nativos no Android (`FR-011`, `FR-012`)

- **Decision**: Usar **`expo-print`** (`printToFileAsync` a partir de um template HTML clínico limpo) + **`expo-sharing`** (`shareAsync`) para gerar o Dossiê Clínico em PDF real e abrir a folha nativa de compartilhamento do Android (WhatsApp, e-mail, Drive, impressão); usar **`expo-file-system`** + **`expo-sharing`** para exportar o `ProfileExportBundle v1` em JSON (LGPD); e **`expo-linking`** para ligações (`tel:`), WhatsApp (`https://wa.me/...`), Google Calendar e abertura de anexos privados.
- **Rationale**: Funciona 100% offline no dispositivo, gera PDF real em menos de 3 segundos (`SC-005`) e oferece experiência Android nativa de compartilhamento.

## 6. Modo Demonstração Persistido no Celular

- **Decision**: Estender `DemoHealthRepository` (ou injetar um adaptador de persistência em `AsyncStorage` via callback opcional `onStateChange` / estado inicial) para que todas as alterações do Modo Demonstração no Android persistam entre reinicializações do app, sem exigir credenciais Firebase.
- **Rationale**: Garante `SC-002` (< 10 segundos no Modo Demonstração) e preserva os testes manuais no celular.
