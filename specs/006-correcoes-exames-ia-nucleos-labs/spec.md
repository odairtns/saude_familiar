# Feature Specification: Correções de Exames, Extração IA (Laudos Evolutivos e Completos), Laboratórios Globais, Núcleo Padrão e Dossiê

**Feature Branch**: `006-correcoes-exames-ia-nucleos-labs`  
**Created**: 2026-12-28  
**Status**: Draft  
**Input**: Rodada de testes reais com 6 pontos reportados pelo usuário + 3 PDFs reais (2 Laudos Evolutivos multi-data e 1 Laudo Completo Delboni / Salomão Zoppi / DASA de 7 páginas).

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Cadastro Inline de Laboratório e Upload Múltiplo de Exames sem Erro (Priority: P0)
Como usuário cadastrando exames e laudos, quero poder cadastrar um novo laboratório diretamente na ficha de exame sem erro de formulário, anexar múltiplos arquivos (PDFs/imagens) no mesmo exame ou processar vários arquivos em lote de forma contínua e clara.

**Acceptance Scenarios**:
1. **Given** usuário está no modal `Novo Exame ou Laudo` (`/exames`), **When** clica em `+ Novo laboratório`, preenche o nome e clica em `Salvar e Selecionar`, **Then** o laboratório é salvo sem erro e selecionado automaticamente no campo, sem submeter ou fechar o modal do exame.
2. **Given** usuário seleciona 2 ou mais arquivos em `Upload em Lote (até 10)` na tela `/exames`, **When** o modal abre, **Then** exibe explicitamente o progresso do lote (`Arquivo 1 de N`, lista de arquivos na fila e botão `Pular`), e ao salvar o arquivo atual avança automaticamente para o próximo arquivo da fila sem fechar abruptamente no primeiro.
3. **Given** usuário está no modal `Novo Exame ou Laudo`, **When** seleciona múltiplos arquivos no seletor do modal, **Then** todos os arquivos selecionados ficam listados como anexos daquele exame (com opção de remover individualmente) e são enviados ao salvar.

### User Story 2 — Extração Assistida por IA Confiável para Laudos Evolutivos e Laudos Completos (Priority: P0)
Como usuário enviando PDFs reais de laboratórios brasileiros (tanto **Laudos Evolutivos** com múltiplas colunas de datas quanto **Laudos Completos** multipágina como Delboni/Salomão Zoppi/DASA), quero que a extração por IA leia corretamente o arquivo sem falso erro de "ilegível ou protegido por senha", extraindo biomarcadores com suas respectivas datas de coleta, unidades, referências e laboratório.

**Acceptance Scenarios**:
1. **Given** usuário anexa um **Laudo Evolutivo** (tabela com 2 a 4+ datas de coleta, valores com vírgula decimal, separador de milhar, `*` e `**`, e tabela de referência na página 2), **When** aciona `Extrair Biomarcadores com IA`, **Then** a API extrai cada medição datada com seu `measuredAt` (`YYYY-MM-DD`), valor numérico ou textual (ex.: `Inferior a 1,3`), unidade e limites de referência, permitindo revisar e salvar tudo para alimentar os gráficos de evolução.
2. **Given** usuário anexa um **Laudo Completo** (ex.: 7 páginas DASA/Delboni/Salomão Zoppi com resultados atuais, tabelas de histórico embutidas e faixas por idade), **When** aciona `Extrair Biomarcadores com IA`, **Then** a API identifica a data da coleta principal, o laboratório (`Delboni / Salomão Zoppi / DASA`), o médico solicitante e os biomarcadores sem duplicar ou confundir tabelas de histórico.
3. **Given** ocorre erro real na chamada Gemini (cota excedida, modelo indisponível, timeout ou JSON inválido), **When** a API responde, **Then** registra diagnóstico detalhado no servidor (`console.error`), tenta fallback de modelo quando aplicável, e retorna mensagem específica e honesta ao usuário (nunca classificando qualquer erro genérico como "arquivo protegido por senha").

### User Story 3 — Núcleo Familiar Padrão Persistente (Priority: P1)
Como usuário com múltiplos núcleos familiares, quero definir explicitamente qual núcleo é o meu **padrão de visualização**, para que o aplicativo sempre abra nesse núcleo ao recarregar a página ou reabrir o app (Web e Android).

**Acceptance Scenarios**:
1. **Given** usuário possui 2+ núcleos em `/familia`, **When** clica em `Definir como padrão` em um núcleo, **Then** essa preferência é persistida em `users/{uid}.defaultFamilyId` (e `localStorage`/`AsyncStorage`), exibindo o selo `Padrão` no núcleo escolhido.
2. **Given** usuário recarrega a página (`F5`) ou faz novo login, **When** o aplicativo carrega os núcleos, **Then** abre automaticamente no núcleo definido como padrão (ou no último núcleo selecionado), nunca trocando arbitrariamente para outro núcleo.

### User Story 4 — Cadastro Global de Laboratórios e Clínicas (Priority: P1)
Como usuário que organiza múltiplos núcleos familiares, quero que o catálogo de laboratórios e clínicas seja **global** (compartilhado entre todos os meus núcleos), evitando recadastrar os mesmos laboratórios (Delboni, Fleury, DASA, etc.) em cada grupo familiar.

**Acceptance Scenarios**:
1. **Given** usuário cadastra um laboratório em `/laboratorios` ou inline em `/exames`, **When** troca para outro núcleo familiar, **Then** o laboratório cadastrado já aparece disponível na listagem e no seletor de exames.
2. **Given** núcleos antigos já possuíam laboratórios salvos em `families/{familyId}/labs`, **When** o usuário lista laboratórios, **Then** a listagem mescla/deduplica os laboratórios globais (`globalLabs`) com eventuais registros legados do núcleo e com as sugestões padrão, sem perda de dados.

### User Story 5 — Marcar / Desmarcar Todos os Blocos no Dossiê PDF (Priority: P2)
Como usuário gerando um Dossiê Clínico para consulta (`/dossie`), quero um botão rápido para **Marcar todos** ou **Desmarcar todos** os blocos de uma vez antes de exportar ou compartilhar o PDF.

**Acceptance Scenarios**:
1. **Given** usuário está em `/dossie` (Web e Android), **When** clica em `Marcar todos`, **Then** todos os checkboxes visíveis ficam marcados; **When** clica em `Desmarcar todos`, **Then** todos os checkboxes ficam desmarcados.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001 (Cadastro Inline sem Form Aninhado)**: `LabSelect` e `ProfessionalSelect` em `apps/web/src/components/selectors/entity-selectors.tsx` NÃO DEVEM renderizar `<form>` aninhado dentro de formulários pais; devem usar container de diálogo com botão `type="button"`, tratamento de erro inline e estado `saving`.
- **FR-002 (Upload Múltiplo & Fluxo de Lote)**: Em `/exames` e `ExamExtractionReviewModal`, o usuário DEVE poder (a) anexar múltiplos arquivos (PDF/imagem) no mesmo exame e (b) no `Upload em Lote (até 10)`, visualizar indicador `Arquivo X de Y`, avançar automaticamente para o próximo arquivo ao salvar sem fechar o modal, ou pular um arquivo.
- **FR-003 (Extração IA Robusta + Suporte a Laudos Evolutivos e Completos)**: `/api/exams/extract` DEVE declarar `maxDuration = 60`, usar `maxOutputTokens: 8192`, fallback seguro de modelos Gemini, parsing resiliente de JSON (removendo cercas markdown), logging de erro no servidor e códigos de erro precisos (`AI_QUOTA_EXCEEDED`, `AI_UNAVAILABLE`, `AI_PARSE_ERROR`, `UNREADABLE_DOCUMENT`). O schema `ExtractedBiomarkerSuggestion` DEVE suportar `measuredAt?: string | null` e `ExamExtractionResponse` DEVE suportar `documentKind` e `suggestedProfessionalName`. Ao salvar no modal, cada biomarcador usa `row.measuredAt || examDate`.
- **FR-004 (Núcleo Familiar Padrão)**: O sistema DEVE persistir `defaultFamilyId` em `users/{uid}` (Firestore) e em armazenamento local (`localStorage` Web / `AsyncStorage` Mobile), oferecer ação `Definir como padrão` em `/familia` (Web e Android) e respeitar essa preferência em todo carregamento.
- **FR-005 (Laboratórios e Clínicas Globais)**: O repositório DEVE armazenar e consultar laboratórios em coleção global `globalLabs` no Firestore (com regra em `firebase/firestore.rules` exigindo usuário autenticado, sem expor dados clínicos), preservando leitura retrocompatível de `families/{familyId}/labs` legados e deduplicação por nome/ID.
- **FR-006 (Marcar/Desmarcar Todos no Dossiê)**: `/dossie` (Web) e `(tabs)/dossier.tsx` (Android) DEVEM oferecer botão/ação rápida `Marcar todos` / `Desmarcar todos` no painel de seleção de blocos.

## Success Criteria *(mandatory)*

- **SC-001**: Cadastrar laboratório inline dentro do modal de exame salva e seleciona o laboratório sem erro ou submissão acidental do formulário pai.
- **SC-002**: Selecionar 2+ arquivos em `Upload em Lote` exibe fila clara (`1 de N`) e permite salvar todos sequencialmente sem perder arquivos; anexar 2+ arquivos no mesmo exame envia todos os documentos.
- **SC-003**: Extração IA trata corretamente os 3 formatos reais anexados (2 Laudos Evolutivos multi-data e 1 Laudo Completo multipágina), com testes unitários simulando payloads reais desses 3 documentos e cenários de erro diferenciados.
- **SC-004**: Recarregar a página mantém o núcleo familiar definido como padrão; laboratórios cadastrados aparecem em todos os núcleos; botão `Marcar todos` / `Desmarcar todos` funciona em Web e Android.
- **SC-005**: `npm run typecheck`, `npm test` (core + web + mobile) e `npm run build` passam 100% sem erros.
