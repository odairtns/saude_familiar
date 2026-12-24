# Quickstart & Validation Guide: Fase 2 — Aplicativo Móvel Android Integrado

**Feature**: `002-fase-2-app-android` | **Date**: 2026-12-24

## Pré-requisitos

- **Node.js 20+** (Windows PowerShell usando `npm.cmd` / `npx.cmd`)
- Para testar no celular Android: aplicativo **Expo Go** instalado no Android (mesma rede Wi-Fi) ou **Android Emulator** (Android Studio).
- *(Opcional para modo nuvem)* Variáveis `EXPO_PUBLIC_FIREBASE_*` e `EXPO_PUBLIC_API_BASE_URL` configuradas em `apps/mobile/.env`.

## 1. Instalação e Validação Automatizada

```powershell
Set-Location "c:\Users\odair\Documents\Projetos\Saude_Familiar"
npm.cmd install
npm.cmd --workspace=@saude-familiar/core test
npm.cmd --workspace=@saude-familiar/mobile test
npm.cmd --workspace=@saude-familiar/mobile run typecheck
```

**Resultado esperado:**
- Testes do `@saude-familiar/core` passam sem regressões.
- Testes unitários do `@saude-familiar/mobile` (estado de sincronização, snapshot offline, gerador HTML do Dossiê PDF e helpers de calendário) passam 100%.
- `tsc --noEmit` no `@saude-familiar/mobile` conclui com 0 erros.

## 2. Execução no Celular Android ou Emulador (Modo Demonstração)

```powershell
npm.cmd --workspace=@saude-familiar/mobile run start
```

1. Escaneie o QR Code com o **Expo Go** no Android (ou pressione `a` para abrir no Android Emulator).
2. Toque em **Entrar no Modo Demonstração** (`SC-002` < 10s).
3. Valide os cenários críticos:
   - **Modo Consulta Rápida & Navegação (`SC-001`, `FR-004`, `FR-005`):** troque entre *Lucas Exemplo* e *Camila Exemplo* no topo; valide as 5 abas fixas (`Início`, `Exames`, `Remédios`, `Dossiê`, `Mais`); confirme que o botão `+` aparece **apenas em `Início`** e abre diretamente os 4 formulários.
   - **Selo de Sincronização (`FR-002a`):** toque no selo no cabeçalho e valide o painel de status (horário da última sincronização, contagem de pendências e botão *Sincronizar agora*).
   - **Exames + Gráficos (`FR-008`):** adicione/edite um exame (testando seleção de arquivo/câmera e modo manual) e valide o gráfico SVG com linhas tracejadas `Mín`/`Máx` e filtros por biomarcador, tipo e laboratório.
   - **Medicações & Vacinas (`FR-009`, `FR-010`):** confira o campo discreto **Motivo** em Medicações, edição de registros e o fluxo de **Importar Carteirinha** em Vacinas.
   - **Dossiê Compartilhável (`SC-005`, `FR-011`):** abra a aba **Dossiê** e toque em **Exportar / Compartilhar PDF** para gerar o PDF nativo e abrir o menu de compartilhamento do Android.
   - **Menu Mais (`FR-012`):** valide Consultas (com *Anotações* e Google Calendar), Especialistas (com *Odontologia/Dentista*, Ligar e WhatsApp), Cirurgias/Internações (multilinha), Ficha do Perfil (dados gestacionais/perinatais + arquivamento 12+), Histórico Familiar (campo *Outro* + cópia entre irmãos), Laboratórios, Núcleo Familiar e Privacidade/LGPD.

## 3. Geração de APK Android Gratuito (EAS Build)

```powershell
cd apps/mobile
npx.cmd eas-cli build --platform android --profile preview
```
*(Gera um `.apk` instalável diretamente no Android usando o plano gratuito do Expo EAS.)*
