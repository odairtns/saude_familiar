# Quickstart & Validation Guide: Fase 1 — Plataforma Web Completa e Núcleo de Saúde Familiar

**Feature**: `001-fase-1-plataforma-web` | **Date**: 2026-12-22

## Pré-requisitos

- **Node.js 20+** (validado em `v26.4.0` no Windows)
- No PowerShell do Windows, utilizar `npm.cmd` e `npx.cmd` caso a política de execução bloqueie scripts `.ps1`.
- *(Opcional para modo nuvem real)* Projeto Firebase configurado (Auth Google + E-mail/Senha, Firestore, Storage) e chave da Gemini API (`GEMINI_API_KEY`).

## 1. Instalação e Validação Automatizada

```powershell
Set-Location "c:\Users\odair\Documents\Projetos\Saude_Familiar"
npm.cmd install
npm.cmd --workspace=@saude-familiar/core test
npm.cmd --workspace=@saude-familiar/web test
npm.cmd --workspace=@saude-familiar/web run build
```

**Resultado esperado:**
- Todos os testes unitários do `@saude-familiar/core` (schemas Zod, catálogos, normalização de biomarcadores, cópia de histórico familiar e exportação JSON) passam sem falhas.
- Testes de contrato das rotas de API (`/api/exams/extract` e `/api/families/invite/accept`) passam.
- Build de produção do Next.js conclui com código `0`.

## 2. Execução Local em Modo Demonstração (Zero Credenciais)

```powershell
npm.cmd --workspace=@saude-familiar/web run dev
```

1. Acesse `http://localhost:3000`.
2. Clique em **Entrar no Modo Demonstração** (deve abrir em `< 10s` — `SC-002`).
3. Valide os cenários críticos:
   - **Troca de Perfil & Modo Consulta Rápida (`SC-001`):** alterne entre o perfil infantil e adulto no seletor do topo; confirme alergias em destaque, medicações ativas, badge de vacinas pendentes, resumo compacto de Histórico Familiar e botão `+` com exatamente 4 atalhos.
   - **Menu & Navegação (`FR-006a/b`):** valide os 4 grupos / 12 itens no Desktop e os 5 itens fixos (`Início`, `Exames`, `Remédios`, `Dossiê`, `Mais`) em viewport mobile.
   - **Dados Gestacionais/Perinatais (`FR-005/005a`):** abra a Ficha Completa do perfil infantil, valide os sub-blocos *Gestação/Pré-Natal* e *Parto e Nascimento*, alterne o interruptor *"Incluir dados gestacionais/perinatais no resumo e no Dossiê PDF"* e confirme o recolhimento sem perda de dados.
   - **Padronização & Vínculo de Profissionais (`SC-004`):** teste `ProfessionalSelect` (com `+ Novo profissional` inline) em Medicações, Exames/Laudos, Consultas e Cirurgias/Internações, e `LabSelect` em Exames.
   - **Exames, IA e Gráficos (`SC-003`):** suba um PDF (ou use a prévia de extração), confirme o aviso de privacidade e a tela obrigatória de revisão, salve e valide o gráfico com faixa sombreada de referência e filtros por tipo/laboratório.
   - **Histórico Familiar (`FR-018/018a`):** adicione condição pré-preenchida agrupada por parentesco e teste o botão **"Copiar histórico familiar de outro perfil"**.
   - **Dossiê PDF & LGPD (`SC-005`):** gere o Dossiê PDF em `/dossie` (verificando a seção agrupada de Histórico Familiar e o respeito ao toggle perinatal) e teste exportação JSON + exclusão em cascata com confirmação forte em `/privacidade`.

## 3. Execução com Firebase + Gemini API Reais

1. Copie `apps/web/.env.example` para `apps/web/.env.local` e preencha:
   - `NEXT_PUBLIC_FIREBASE_*` (configuração do app Web no Firebase)
   - `FIREBASE_ADMIN_*` (service account para validação de tokens e convites)
   - `GEMINI_API_KEY` (Google AI Studio)
2. Publique as regras em `firebase/firestore.rules` e `firebase/storage.rules` (ou execute com Firebase Emulators).
3. Teste login com Google / E-mail, geração e aceite de convite por um segundo usuário e tentativa de acesso cruzado entre núcleos (`SC-006`).
