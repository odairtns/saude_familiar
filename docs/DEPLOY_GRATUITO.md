# Guia de Publicação Gratuita — Saúde Familiar V2 (R$ 0,00/mês)

Este guia descreve o passo a passo completo para colocar o **Saúde Familiar V2** (Web + Banco Contínuo + Arquivos Privados + Extração IA + Aplicativo Android `.apk`) no ar em camadas gratuitas sustentáveis, **sem hibernação por inatividade**.

> **Tempo estimado:** ~25 minutos para Web + nuvem | ~15 minutos para gerar o `.apk` Android.

---

## Etapa 1 — Firebase (Autenticação, Firestore e Storage Privado)

1. Acesse o [Firebase Console](https://console.firebase.google.com) e clique em **Adicionar projeto** (ex.: `saude-familiar-prod`).
2. **Ativar Authentication:**
   - Menu **Build → Authentication → Começar**.
   - Ative os provedores **E-mail/senha** e **Google**.
3. **Ativar Cloud Firestore (nunca hiberna):**
   - Menu **Build → Firestore Database → Criar banco de dados**.
   - Escolha a região mais próxima (ex.: `southamerica-east1` — São Paulo) e modo de produção.
4. **Ativar Firebase Storage (cota gratuita de 5 GB/mês):**
   - Para usar o Storage, o Firebase solicita ativar o plano **Blaze** (pague apenas se ultrapassar a cota gratuita generosa).
   - **Importante — Alerta de Orçamento:** no [Google Cloud Billing](https://console.cloud.google.com/billing), crie um **Alerta de Orçamento** de **R\$ 5,00** (com notificações em 50%, 90% e 100%) para ter tranquilidade total de custo zero.
   - Menu **Build → Storage → Começar** na mesma região.
5. **Publicar Regras de Segurança e Índices:**
   No diretório raiz do projeto (com `firebase-tools` instalado via `npm i -g firebase-tools`):
   ```powershell
   npx.cmd firebase-tools login
   npx.cmd firebase-tools use --add   # selecione seu projeto
   npx.cmd firebase-tools deploy --only firestore:rules,firestore:indexes,storage
   ```
6. **Registrar App Web e copiar variáveis públicas:**
   - Em **Configurações do Projeto → Seus aplicativos → Web (`</>`)**, registre `Saúde Familiar Web` e copie os 6 valores `NEXT_PUBLIC_FIREBASE_*`.
7. **Gerar Credencial de Servidor (Firebase Admin):**
   - Em **Configurações do Projeto → Contas de serviço → Gerar nova chave privada**.
   - Do JSON baixado, anote apenas `project_id`, `client_email` e `private_key` (nunca versione esse arquivo no Git!).

---

## Etapa 2 — Gemini API (Extração Assistida Gratuita)

1. Acesse o [Google AI Studio](https://aistudio.google.com/apikey).
2. Clique em **Create API Key** e copie a chave.
3. Configure-a **exclusivamente** na variável de servidor `GEMINI_API_KEY` (jamais em `NEXT_PUBLIC_*` ou `EXPO_PUBLIC_*`).

---

## Etapa 3 — Publicação da Plataforma Web na Vercel (Hobby — Gratuito)

1. Acesse [vercel.com](https://vercel.com) e importe o repositório `odairtns/saude_familiar`.
2. Em **Root Directory**, selecione `apps/web`.
3. Em **Environment Variables**, cadastre todas as chaves listadas em `apps/web/.env.example`:
   - `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`
   - `GEMINI_API_KEY`
   - `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` *(mantenha as quebras `\n` entre aspas)*
4. Clique em **Deploy**. Ao concluir, anote a URL pública HTTPS (ex.: `https://saude-familiar.vercel.app`).
5. **Autorizar domínio no Firebase Auth:**
   - Volte ao Firebase Console → **Authentication → Settings → Authorized domains** e adicione o domínio `.vercel.app` gerado.

---

## Etapa 4 — Verificação Automatizada de Prontidão

Antes de gerar o APK Android, preencha `apps/mobile/.env` usando `apps/mobile/.env.example` (com os mesmos dados públicos do Firebase + `EXPO_PUBLIC_API_BASE_URL=https://sua-url.vercel.app`) e rode:

```powershell
cd c:\Users\odair\Documents\Projetos\Saude_Familiar
node scripts/verify-readiness.mjs --strict
```

Confirme que o relatório retorna **`Pronto para Produção (nuvem): SIM`** e **0 erros**.

---

## Etapa 5 — Geração do APK Android Gratuito (Expo EAS Build)

1. Crie uma conta gratuita em [expo.dev](https://expo.dev).
2. No diretório `apps/mobile`, execute:
   ```powershell
   cd c:\Users\odair\Documents\Projetos\Saude_Familiar\apps\mobile
   npx.cmd eas-cli login
   npx.cmd eas-cli build --platform android --profile preview
   ```
3. Configure as variáveis `EXPO_PUBLIC_*` no painel do projeto no Expo (ou via `eas secret:create` / `eas.json` env) caso queira embuti-las no build na nuvem.
4. Ao finalizar (~8–12 minutos), a Expo gera um **QR Code / link direto do arquivo `.apk`**.
5. Baixe e instale o `.apk` nos celulares Android da família (habilitando *Instalar apps desconhecidos* apenas para o navegador durante a instalação).

---

## Próximo Passo

Com a Web publicada e o `.apk` instalado, execute o roteiro [SMOKE_TEST_PRODUCAO.md](./SMOKE_TEST_PRODUCAO.md).
