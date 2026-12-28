# Research & Root Cause Analysis — Feature 006

**Feature**: `006-correcoes-exames-ia-nucleos-labs`  
**Date**: 2026-12-28  
**Input**: 6 problemas reportados em testes reais + 3 PDFs clínicos reais (2 Laudos Evolutivos e 1 Laudo Completo Delboni/Salomão Zoppi/DASA).

---

## R-01: Erro ao cadastrar laboratório na ficha de exame

- **Root Cause Identificada**: Em `apps/web/src/components/selectors/entity-selectors.tsx`, `LabSelect` (linha 255) e `ProfessionalSelect` (linha 115) renderizam `<form onSubmit={handleQuickCreate}>` dentro de um modal que vive na árvore DOM de um `<form>` pai (`ExamExtractionReviewModal`, `MedicacoesPage`, `ConsultasPage`, `CirurgiasInternacoesPage`). Em HTML5, `<form>` aninhado é inválido: o navegador descarta a tag interna ou propaga o submit para o formulário externo, falhando validação ou quebrando o cadastro. Além disso, `handleQuickCreate` não tinha `try/catch` nem estado `saving`.
- **Decision**: Substituir o `<form>` interno em `LabSelect` e `ProfessionalSelect` por `<div>` com `onClick` explícito (`type="button"`), `onKeyDown` para `Enter` (com `e.preventDefault(); e.stopPropagation()`), estado `saving` e exibição de erro inline.
- **Rationale**: Elimina completamente o aninhamento inválido de `<form>` em todas as telas da aplicação sem precisar de portals complexos.
- **Alternatives considered**:
  - *Renderizar o sub-modal via `createPortal(..., document.body)`*: Ainda propaga eventos sintéticos do React pelo React tree (`onSubmit` continuaria borbulhando para o `<form>` pai em React!). Remover o `<form>` interno resolve ambos os problemas (DOM e React event bubbling).

---

## R-02: Upload de vários arquivos em Exames e Laudos

- **Root Cause Identificada**:
  1. Em `apps/web/src/app/(app)/exames/page.tsx`, ao selecionar 2 arquivos no botão `Upload em Lote (até 10)`, `handleBatchFiles` coloca os 2 em `batchQueue` e abre `ExamExtractionReviewModal` com `initialFile={batchQueue[0]}`. Porém, dentro do modal não há nenhum indicador de que existem mais arquivos na fila (`1 de 2`), e ao clicar em Salvar, `ExamExtractionReviewModal` chama `onSaved()` e imediatamente `onClose()` (`setModalOpen(false)`), fechando o modal em vez de avançar automaticamente para o arquivo 2!
  2. Além disso, quando o usuário quer anexar 2 arquivos ao **mesmo** exame dentro do modal, o `<input type="file">` do modal não possui atributo `multiple` e armazena apenas `file: File | null`.
- **Decision**:
  1. Suportar **múltiplos arquivos no mesmo exame** dentro de `ExamExtractionReviewModal` (`files: File[]`, atributo `multiple`, lista de chips com botão remover individual e envio de todos no `handleSave`, escolhendo qual arquivo rodar na IA se houver mais de um).
  2. No fluxo de **Upload em Lote** (`ExamesPage` → `ExamExtractionReviewModal`): passar `batchInfo={{ current: 1, total: batchQueue.length, remainingNames }}` e callback `onSkipBatchItem`; exibir faixa clara no topo do modal (`Upload em Lote — Arquivo 1 de 2`) e, ao salvar um item do lote quando ainda restarem arquivos na fila, **manter o modal aberto** avançando automaticamente para o próximo arquivo (`batchQueue.slice(1)`)!
- **Rationale**: Atende tanto quem seleciona 2 PDFs de exames distintos (fluxo de lote contínuo) quanto quem anexa 2 páginas/arquivos ao mesmo exame.
- **Alternatives considered**:
  - *Salvar automaticamente todos os arquivos do lote sem revisão*: Viola o Princípio II da Constituição (conferência e aprovação manual obrigatória antes da gravação no banco).

---

## R-03: Núcleo familiar alterado ao recarregar a página + definição de núcleo padrão

- **Root Cause Identificada**: Em `apps/web/src/lib/app-context.tsx` e `apps/mobile/src/lib/mobile-context.tsx`, `activeFamilyId` inicia como `null` em memória e nunca é persistido. Ao recarregar a página, `listUserFamilies` retorna os documentos na ordem do Firestore e seleciona `userFamilies[0]`, trocando o núcleo do usuário.
- **Decision**:
  - Persistir `defaultFamilyId` em `users/{uid}` no Firestore (novo campo opcional `defaultFamilyId` em `userProfileSchema` + métodos `getDefaultFamilyId(uid)` / `setDefaultFamilyId(uid, familyId)` no `HealthDataRepository`) **e** em cache local (`localStorage` na Web / `AsyncStorage` no Mobile) para aplicação instantânea sem flash.
  - Ordem de resolução no carregamento: `defaultFamilyId` (se ainda existir em `userFamilies`) → último núcleo selecionado em cache local → `userFamilies[0]`.
  - Adicionar botão/badge explícito **`Definir como padrão` / `Núcleo Padrão`** em `/familia` (Web e Android).
- **Rationale**: Sincroniza a preferência entre sessões e dispositivos (Web + Android) e dá controle explícito ao usuário.
- **Alternatives considered**:
  - *Apenas `localStorage`*: Não sincronizaria entre navegadores nem entre Web e Android. Combinar `users/{uid}.defaultFamilyId` + cache local resolve ambos.

---

## R-04: Cadastro global de laboratórios e clínicas

- **Contexto Constitucional**: O Princípio I exige isolamento de *dados clínicos e documentos* em `families/{familyId}`. Laboratórios e clínicas (`Delboni`, `Fleury`, `Sabin`, `DASA`) são metadados cadastrais de referência (não contêm PHI/dados de pacientes).
- **Decision**:
  - Criar coleção top-level **`globalLabs/{labId}`** no Cloud Firestore, com regra em `firebase/firestore.rules`:
    ```
    match /globalLabs/{labId} {
      allow read: if isSignedIn();
      allow create, update: if isSignedIn();
      allow delete: if isSignedIn() && (resource.data.createdBy == request.auth.uid || !('createdBy' in resource.data));
    }
    ```
  - Estender `labSchema` com campos opcionais `scope?: "global" | "family"` e `createdBy?: string`.
  - Atualizar `FirebaseHealthRepository.listLabs(familyId)` para consultar `globalLabs` + `families/{familyId}/labs` (legados), deduplicando por ID e nome normalizado (ordenados alfabeticamente).
  - Atualizar `FirebaseHealthRepository.saveLab(familyId, input, actorUid)` para gravar em `globalLabs/{id}` (com `scope: "global"`, `createdBy: actorUid`), mantendo compatibilidade de assinatura com `HealthDataRepository`.
  - Atualizar `DemoHealthRepository` para manter `globalLabs: Lab[]` compartilhado entre todos os núcleos no modo demonstração.
  - Lembrar de publicar as regras atualizadas do Firestore (`firebase/firestore.rules`) no projeto Firebase!
- **Rationale**: Mantém 100% de retrocompatibilidade com exames já vinculados a `labId`/`labName`, evita retrabalho entre núcleos e preserva intacto o isolamento clínico multi-tenant.
- **Alternatives considered**:
  - *Copiar laboratórios para cada família ao criar novo núcleo*: Gera duplicação e divergência quando um laboratório é editado ou adicionado depois.

---

## R-05: Falha na Extração por IA + Suporte a Laudos Evolutivos e Laudos Completos

- **Root Cause Identificada**:
  1. Em `apps/web/src/lib/api/exam-extract.ts`, o bloco `catch (err)` (linha 207) não faz `console.error(err)` e classifica **qualquer exceção** (exceto `AI_UNAVAILABLE`) como `UNREADABLE_DOCUMENT` (`"Não foi possível ler o documento (arquivo ilegível ou protegido por senha)"`). Assim, falhas de modelo (`GEMINI_MODEL` desatualizado/indisponível), cota/rate-limit (`429`), truncamento de JSON em PDFs densos ou timeout da Serverless Function na Vercel (sem `export const maxDuration = 60;`) eram mascaradas como "arquivo ilegível".
  2. Os 3 PDFs reais anexados revelam 2 padrões brasileiros reais críticos:
     - **Laudo Evolutivo (PDF 1 e PDF 2)**: Tabela com 2 páginas e **4 datas de coleta** em colunas (`20/04/2024`, `22/09/2024`, `20/07/2025`, `08/02/2026`, `29/08/2026`), ~25 biomarcadores por página, vírgula decimal (`5,71`), ponto de milhar (`298.000`, `7.600`), marcadores `*` (fora da referência) e `**` (mudança de metodologia/faixa), desigualdades (`Inferior a 1,3`), e referências na Página 2 (`Tabela de Referência 1..9`).
     - **Laudo Completo (PDF 3 — Delboni / Salomão Zoppi / DASA, 7 páginas)**: Cabeçalho com `DATA COLETA/RECEBIMENTO: 29/08/2026 10:04`, `Solicitante: Dr(a) Ana Carolina...`, `DN: 11/11/2021 | 4 anos e 9 meses`, tabelas de `Histórico` embutidas para cada exame e referências estratificadas por idade (`2 a 12 anos: 5,5 a 12,1 µg/dL`).
- **Decision**:
  1. Adicionar `export const maxDuration = 60;` em `apps/web/src/app/api/exams/extract/route.ts` (compatível com Vercel Fluid Compute / funções serverless).
  2. Em `apps/web/src/lib/api/exam-extract.ts`:
     - Tentar lista de modelos em fallback (`[process.env.GEMINI_MODEL, "gemini-2.5-flash", "gemini-2.0-flash"]`, deduplicada) caso o modelo configurado retorne 404/indisponível.
     - Definir `maxOutputTokens: 8192` e `temperature: 0.1` na chamada Gemini.
     - Prompt especializado para laudos brasileiros (explicitando regras para **Laudo Evolutivo** multi-data, **Laudo Completo** com histórico embutido, conversão de vírgula decimal/milhar PT-BR, valores textuais `Inferior a X`, leitura de tabelas de referência em páginas seguintes e seleção da faixa etária do paciente quando presente no cabeçalho).
     - Extrair `measuredAt?: string | null` (`YYYY-MM-DD`) por biomarcador, `documentKind: "laudo_evolutivo" | "laudo_completo" | "outro"`, e `suggestedProfessionalName?: string | null`.
     - Parser JSON resiliente: remover cercas ```` ```json ... ``` ```` se presentes, e se `JSON.parse` falhar, tentar recuperar JSON delimitado `{...}` antes de falhar.
     - Logging estruturado (`console.error("[exam-extract]", ...)`) e classificação honesta de erros: `AI_QUOTA_EXCEEDED` (429), `AI_TIMEOUT` (504), `AI_UNAVAILABLE` (503), `AI_PARSE_ERROR` (502), reservando `UNREADABLE_DOCUMENT` (422) apenas quando o documento realmente não pode ser decodificado/lido.
  3. Em `ExamExtractionReviewModal`:
     - Exibir coluna editável **`Data da Coleta`** (`measuredAt`) por biomarcador quando o laudo trouxer múltiplas datas (Laudo Evolutivo), e gravar cada `ExamResult` com `measuredAt: row.measuredAt || examDate` — populando gráficos históricos completos em uma única importação!
     - Auto-selecionar laboratório correspondente (por nome parcial, ex.: `Delboni` / `Dasa`) quando `suggestedLabName` vier preenchido.
- **Rationale**: Resolve tanto a falha técnica em produção quanto o caso de uso real dos 3 PDFs anexados pelo usuário.
- **Alternatives considered**:
  - *Extrair texto via `pdf-parse` no Node.js antes de mandar para o Gemini*: PDFs brasileiros de laboratórios frequentemente têm tabelas complexas com layout em colunas onde a visão multimodal nativa do Gemini (`inlineData` PDF) lê colunas/datas com muito mais fidelidade do que texto plano extraído.

---

## R-06: Marcar / Desmarcar Todos no Dossiê PDF

- **Decision**: Adicionar botão alternável **`Marcar todos` / `Desmarcar todos`** no cabeçalho da seção `"Blocos incluídos na prévia e no PDF"` em `apps/web/src/app/(app)/dossie/page.tsx` e `apps/mobile/app/(tabs)/dossier.tsx`. Se todos os blocos visíveis estiverem marcados, o botão exibe `Desmarcar todos`; caso contrário, exibe `Marcar todos`.
- **Rationale**: Ação de 1 clique intuitiva, sem adicionar poluição visual.
