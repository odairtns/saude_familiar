# Feature Specification: Fase 2 — Aplicativo Móvel Android Integrado

**Feature Branch**: `002-fase-2-app-android`

**Created**: 2026-12-24

**Status**: Draft

**Input**: User description: "Fase 2 (App Android Expo)"

## Clarifications

### Session 2026-12-24

- Q: Como o usuário saberá que os registros do aplicativo Android estão sincronizados com a nuvem ou pendentes de envio? → A: Selo discreto e clicável no cabeçalho com 4 estados claros (*Sincronizado*, *Sincronizando*, *Offline* e *Modo Demo*); ao tocar, exibe um resumo com data/hora da última sincronização, contagem de alterações aguardando envio e botão **"Sincronizar agora"** (além de puxar para atualizar — pull-to-refresh — nas listas).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Acesso Móvel, Modo Demonstração e Disponibilidade Offline em Consultórios (Priority: P1)

Como responsável acompanhando um familiar em um hospital ou consultório com sinal de internet instável, quero abrir o aplicativo Android instalado no meu celular, acessar rapidamente minha conta (ou o Modo Demonstração para avaliação) e consultar os dados já sincronizados do meu núcleo familiar mesmo offline, com sincronização automática assim que a conexão retornar.

**Why this priority**: É a razão central de existir um aplicativo Android dedicado — garantir acesso confiável e instantâneo aos dados clínicos em qualquer consultório ou emergência, totalmente integrado aos mesmos dados da plataforma Web.

**Independent Test**: Pode ser testada abrindo o aplicativo Android, entrando no Modo Demonstração (ou autenticando na mesma conta usada na Web), verificando o carregamento dos mesmos perfis e registros da família e confirmando que os dados permanecem legíveis ao colocar o celular em modo avião.

**Acceptance Scenarios**:

1. **Given** um usuário abrindo o aplicativo Android pela primeira vez, **When** toca em "Entrar no Modo Demonstração", **Then** acessa em menos de 10 segundos a experiência completa com perfis e registros fictícios não sensíveis salvos localmente no dispositivo.
2. **Given** um usuário autenticado com a mesma conta da plataforma Web, **When** realiza uma alteração na Web ou no aplicativo Android, **Then** ambos os ambientes refletem o mesmo núcleo familiar, perfis, permissões (`admin`, `editor`, `viewer`) e registros clínicos sem necessidade de reativação manual do serviço.
3. **Given** um usuário com dados previamente carregados no celular que entra em um local sem sinal de internet, **When** abre o aplicativo e consulta a ficha, medicações e exames do perfil ativo, **Then** visualiza os dados em cache com um indicador discreto de estado offline e sem travamentos.

---

### User Story 2 - Navegação Mobile Enxuta e Dashboard "Modo Consulta Rápida" (Priority: P1)

Como pai, mãe ou responsável no momento da triagem médica, quero alternar de perfil com um único toque no topo da tela, navegar por uma barra inferior fixa e enxuta com o Dossiê sempre à mão e enxergar no Dashboard o resumo clínico crítico (alergias em alto contraste, tipo sanguíneo, condições crônicas, medicações ativas e vacinas pendentes), com o botão `+` de ações rápidas disponível exclusivamente no Dashboard.

**Why this priority**: Maximiza a velocidade de leitura com uma mão só durante consultas presenciais e mantém paridade total com a ergonomia validada na Fase 1.

**Independent Test**: Pode ser testada alternando entre dois perfis no cabeçalho do app Android, confirmando a atualização instantânea dos cards do Dashboard, validando os 5 itens fixos da barra inferior (`Início`, `Exames`, `Remédios`, `Dossiê`, `Mais`), verificando que o botão `+` aparece apenas em `Início` e alternando entre tema claro (padrão) e tema escuro.

**Acceptance Scenarios**:

1. **Given** um usuário na tela inicial do aplicativo, **When** toca no avatar de outro membro da família no seletor horizontal do topo, **Then** todo o Dashboard e as demais abas passam imediatamente a exibir os dados do perfil selecionado.
2. **Given** um usuário navegando pelo aplicativo Android, **When** observa a barra de navegação inferior, **Then** encontra exatamente 5 abas fixas — **Início**, **Exames**, **Remédios**, **Dossiê** e **Mais** — e o botão flutuante `+` (com os 4 atalhos: Novo Exame, Nova Consulta, Nova Medicação e Nova Vacina) aparece somente na aba **Início**.
3. **Given** um usuário na aba **Início**, **When** visualiza o Card Fixo de Resumo Clínico, **Then** identifica imediatamente nome, idade, tipo sanguíneo, alergias em destaque de alto contraste, condições crônicas, medicações ativas, badge passivo de vacinas pendentes, biomarcadores fora da faixa, próximas consultas e resumo clicável de Histórico Familiar.

---

### User Story 3 - Exames, Captura pela Câmera/Arquivos, Extração Assistida e Evolução de Biomarcadores (Priority: P1)

Como usuário no celular, quero consultar meus laudos e exames, abrir PDFs/imagens diretamente na tela para mostrar ao médico, registrar novos exames tirando foto ou selecionando um PDF do dispositivo com extração assistida de biomarcadores (após ciência de privacidade e revisão obrigatória) ou preenchimento manual, e visualizar a evolução dos biomarcadores com limites mínimo e máximo de referência claros.

**Why this priority**: Permite registrar exames logo ao recebê-los no celular e exibir o histórico visual de resultados durante a consulta sem depender de um computador.

**Independent Test**: Pode ser testada selecionando um PDF ou foto do dispositivo na aba Exames, revisando ou preenchendo manualmente os biomarcadores com `Ref. Mín` e `Ref. Máx` legíveis, salvando o exame vinculado a laboratório e médico cadastrados e conferindo o resultado na visualização de evolução com filtros por biomarcador, tipo de exame e laboratório.

**Acceptance Scenarios**:

1. **Given** um usuário na aba **Exames**, **When** toca em "Novo Exame" e seleciona um PDF ou tira foto do laudo pela câmera, **Then** pode optar pela extração assistida (mediante confirmação explícita do aviso de privacidade) recebendo os campos sugeridos em tela de conferência editável, ou seguir 100% manualmente.
2. **Given** um exame com anexo privado já salvo, **When** o usuário toca no anexo na lista de exames, **Then** o arquivo é aberto/visualizado de forma legível para apresentação imediata ao profissional de saúde.
3. **Given** resultados numéricos de um biomarcador ao longo do tempo, **When** o usuário acessa a aba **Indicadores** dentro de Exames, **Then** visualiza a evolução temporal com indicação clara dos limites mínimo e máximo de referência, destaque para valores fora da faixa e filtros por biomarcador, tipo de exame e laboratório.

---

### User Story 4 - Medicações, Carteira de Vacinação (com Foto da Carteirinha) e Dossiê Compartilhável (Priority: P2)

Como responsável gerenciando tratamentos e imunizações pelo celular, quero consultar, cadastrar e editar medicações (com motivo discreto, prescritor e reações adversas), atualizar a carteira de vacinação tirando foto da carteirinha física para importar múltiplas doses após revisão, e compartilhar o Dossiê Clínico do paciente diretamente pelo menu nativo do Android (WhatsApp, e-mail ou PDF).

**Why this priority**: Aproveita os pontos fortes do smartphone (câmera para carteirinha de vacinação e compartilhamento nativo do Dossiê com o consultório).

**Independent Test**: Pode ser testada cadastrando e editando uma medicação com motivo e reação adversa, usando o fluxo de importação por foto na Carteira de Vacinação (em Modo Demo ou com serviço ativo) e acionando o compartilhamento do Dossiê na aba **Dossiê**.

**Acceptance Scenarios**:

1. **Given** um usuário na aba **Remédios**, **When** alterna entre *Em Uso* e *Histórico* ou edita um medicamento, **Then** visualiza o motivo/indicação de forma discreta junto à dosagem e prescritor, mantendo o destaque visual reservado às reações adversas.
2. **Given** um usuário na **Carteira de Vacinação**, **When** aciona "Importar da Carteirinha", seleciona uma foto ou captura pela câmera e aceita o aviso de privacidade, **Then** visualiza a lista de vacinas identificadas em uma tela de revisão editável para confirmar e salvar múltiplas doses de uma só vez.
3. **Given** um usuário na aba **Dossiê**, **When** aciona "Compartilhar / Exportar Dossiê", **Then** o aplicativo gera o resumo clínico consolidado (respeitando o controle de relevância dos dados gestacionais/perinatais e agrupando o Histórico Familiar por parentesco) e abre a folha nativa de compartilhamento do Android.

---

### User Story 5 - Menu "Mais" Completo com Paridade dos Módulos Clínicos e Gestão Familiar (Priority: P2)

Como usuário que utiliza o aplicativo Android como principal ferramenta no dia a dia, quero acessar pelo menu **Mais** todos os módulos complementares — **Consultas**, **Vacinas**, **Especialistas**, **Cirurgias e Internações**, **Ficha do Perfil**, **Histórico Familiar**, **Núcleo Familiar**, **Laboratórios e Clínicas** e **Privacidade/LGPD** — com criação, edição, exclusão e seletores padronizados idênticos aos da Web.

**Why this priority**: Garante que o usuário nunca fique "preso" ao computador para atualizar consultas, especialistas, cirurgias, histórico familiar ou convites da família.

**Independent Test**: Pode ser testada abrindo a aba **Mais** e navegando em cada um dos 9 módulos, verificando edição de registros, atalho direto de telefone/WhatsApp em Especialistas (incluindo categoria Odontologia/Dentista), cópia de Histórico Familiar entre irmãos, exportação de consulta para calendário e exportação JSON LGPD.

**Acceptance Scenarios**:

1. **Given** um usuário em **Mais → Especialistas**, **When** toca em Ligar ou WhatsApp em um card de médico, terapeuta ou dentista, **Then** o Android abre diretamente o discador ou a conversa no WhatsApp do profissional.
2. **Given** um usuário em **Mais → Consultas**, **When** visualiza uma consulta agendada ou edita suas anotações, **Then** consegue atualizar o campo "Anotações" e adicionar o compromisso ao calendário do dispositivo/Google Calendar.
3. **Given** um usuário em **Mais → Ficha do Perfil**, **When** cria ou edita um perfil infantil, **Then** encontra as listas pré-preenchidas (Tipo Sanguíneo, Parentesco, Sexo), os 2 sub-blocos de Dados Gestacionais/Perinatais e o controle explícito de arquivamento aos 12+ anos sem perda de dados.
4. **Given** um usuário em **Mais → Privacidade / LGPD**, **When** solicita exportar dados do perfil ou excluir definitivamente um perfil com confirmação forte, **Then** o aplicativo exporta o arquivo portátil estruturado (JSON) via compartilhamento nativo ou executa a exclusão em cascata.

---

### Edge Cases

- **Permissão de câmera ou galeria negada no Android:** Se o usuário negar acesso à câmera ou aos arquivos do dispositivo, o aplicativo exibe mensagem clara orientando como conceder permissão nas configurações do aparelho sem travar o fluxo manual.
- **Perda de conexão durante tentativa de extração assistida ou upload:** Ao tentar enviar um arquivo para extração assistida ou anexar novo documento sem internet, o aplicativo informa que a operação requer conectividade ativa e permite salvar o registro textual localmente para anexar depois.
- **Arquivo acima de 10 MB ou formato não suportado:** O aplicativo valida tamanho e tipo (PDF, JPG, PNG, WebP) antes do envio, exibindo alerta imediato.
- **Teclado virtual sobrepondo formulários longos:** Todos os formulários e modais de revisão ajustam a rolagem automaticamente para que campos e botões de salvar permaneçam acessíveis com o teclado Android aberto.
- **Diferentes tamanhos de tela e orientação:** A interface adapta-se sem corte de texto (como rótulos `Ref. Mín` e `Ref. Máx`) em celulares compactos e telas grandes.
- **Papel `viewer` tentando alterar dados:** Usuários com papel somente leitura visualizam claramente o modo consulta sem ações de exclusão ou modificação destrutiva.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O aplicativo Android MUST permitir autenticação com e-mail/senha (integrada à mesma base de usuários da Fase 1) e entrada imediata em **Modo Demonstração** com dados fictícios não sensíveis persistidos localmente no dispositivo.
- **FR-002**: O aplicativo Android MUST sincronizar os mesmos núcleos familiares, papéis (`admin`, `editor`, `viewer`, com `caregiver` previsto estruturalmente), perfis e registros clínicos da plataforma Web, mantendo os dados carregados acessíveis para leitura offline.
- **FR-002a**: O cabeçalho global do aplicativo Android MUST exibir um selo discreto e clicável de status de sincronização com 4 estados (*Sincronizado*, *Sincronizando*, *Offline* e *Modo Demo*); ao tocá-lo, MUST abrir um resumo mostrando a data/hora da última sincronização bem-sucedida, a quantidade de alterações locais aguardando envio e um botão **"Sincronizar agora"**, complementado por gesto de puxar para atualizar (*pull-to-refresh*) nas telas de listagem.
- **FR-003**: O aplicativo Android MUST exibir seletor global de perfil fixo no topo para troca em 1 toque e iniciar em tema claro limpo como padrão com alternância para modo escuro.
- **FR-004**: A navegação principal do aplicativo Android MUST apresentar barra inferior fixa com exatamente 5 abas — **Início**, **Exames**, **Remédios**, **Dossiê** e **Mais** — onde **Mais** organiza o acesso a Consultas, Vacinas, Especialistas, Cirurgias e Internações, Ficha do Perfil, Histórico Familiar, Núcleo Familiar, Laboratórios e Clínicas e Privacidade/LGPD.
- **FR-005**: O botão flutuante `+` (Ações Rápidas) MUST ser exibido exclusivamente na aba **Início (Dashboard)**, abrindo exatamente 4 atalhos (Novo Exame, Nova Consulta, Nova Medicação e Nova Vacina) que levam diretamente ao respectivo formulário de criação.
- **FR-006**: A aba **Início** MUST operar em "Modo Consulta Rápida" exibindo Card Fixo de Resumo Clínico (nome, idade, tipo sanguíneo, alergias em alto contraste, condições crônicas e acesso à Ficha Completa), lista de medicações ativas, badge passivo de vacinas pendentes/próximas, biomarcadores fora da faixa, próximas consultas e resumo clicável de Histórico Familiar.
- **FR-007**: O aplicativo Android MUST reutilizar integralmente os mesmos catálogos pré-preenchidos (Tipo Sanguíneo, Parentesco, Sexo, Tipo de Parto, Especialidades Médicas/Terapêuticas/Odontológicas com `CRO`, Tipos de Exame com opção *Painel / Múltiplos Exames*, Condições de Histórico Familiar, Graus de Parentesco e Catálogo de Biomarcadores) e regras de validação da Fase 1.
- **FR-008**: O módulo de **Exames e Laudos** no Android MUST permitir selecionar PDF ou capturar/escolher imagem do dispositivo (até 10 MB), acionar extração assistida de biomarcadores com ciência explícita de privacidade e tela obrigatória de revisão/edição (ou cadastro 100% manual), editar exames já salvos, visualizar anexos e consultar a evolução temporal de biomarcadores com limites mínimo/máximo visíveis e filtros por biomarcador, tipo de exame e laboratório.
- **FR-009**: O módulo de **Medicações** no Android MUST separar *Em Uso* e *Histórico Completo*, exibir o campo discreto **Motivo / Indicação** junto à dosagem/prescritor, manter bloco dedicado para **Reações Adversas** e suportar criação, edição, encerramento/reativação e exclusão.
- **FR-010**: O módulo de **Carteira de Vacinação** no Android MUST agrupar doses em *Pendentes/Próximas* e *Aplicadas*, suportar criação, edição e exclusão, e oferecer **Importação Assistida da Carteirinha** via câmera/galeria/PDF com aviso de privacidade e tela de conferência para salvar múltiplas vacinas de uma só vez.
- **FR-011**: O módulo de **Dossiê** (acessível em 1 toque na barra inferior) MUST apresentar prévia limpa do resumo clínico do perfil ativo (respeitando o controle de relevância perinatal e agrupando o Histórico Familiar por parentesco) e permitir compartilhamento/exportação nativa do documento pelo Android.
- **FR-012**: Todos os módulos acessíveis via **Mais** (**Consultas** com campo "Anotações" e adição ao calendário, **Especialistas** com discagem/WhatsApp diretos e categoria Odontologia, **Cirurgias e Internações** com campos multilinha, **Ficha do Perfil** com dados gestacionais/perinatais e arquivamento 12+, **Histórico Familiar** com campo "Outro" e cópia entre perfis, **Laboratórios e Clínicas**, **Núcleo Familiar** com convites e **Privacidade/LGPD** com exportação JSON e exclusão em cascata) MUST suportar visualização, criação, edição e exclusão respeitando o papel do usuário.
- **FR-013**: Todos os formulários que referenciam profissional de saúde ou laboratório MUST oferecer seletor conectado à base do núcleo com cadastro rápido inline sem perda do preenchimento atual.
- **FR-014**: O aplicativo Android MUST exibir aviso explícito de natureza estritamente organizacional e nunca emitir diagnósticos médicos, interpretações clínicas ou recomendações terapêuticas.

### Key Entities *(include if feature involves data)*

- O aplicativo Android opera sobre exatamente as **14 entidades de domínio** já definidas na Fase 1 (**Núcleo Familiar**, **Convite Familiar**, **Perfil de Saúde**, **Profissional de Saúde**, **Laboratório / Clínica**, **Exame / Laudo**, **Resultado de Biomarcador**, **Medicação**, **Vacina**, **Consulta / Atendimento**, **Cirurgia / Internação**, **Histórico Familiar**, **Documento Anexo** e **Registro de Auditoria**), garantindo 100% de compatibilidade bidirecional entre Android e Web.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um usuário no aplicativo Android consegue abrir o Modo Consulta Rápida, trocar de perfil e visualizar alergias, tipo sanguíneo e medicações ativas em menos de 5 segundos (no máximo 2 toques).
- **SC-002**: Um novo usuário consegue explorar o aplicativo Android no Modo Demonstração em menos de 10 segundos sem configurar conta ou servidor.
- **SC-003**: Dados já sincronizados permanecem 100% legíveis no aplicativo Android quando o aparelho fica sem conexão (modo avião), com retorno automático à sincronização quando a rede é restabelecida.
- **SC-004**: 100% das alterações feitas no aplicativo Android (perfis, exames, medicações, vacinas, consultas, cirurgias, histórico familiar, especialistas e laboratórios) aparecem corretamente na plataforma Web do mesmo núcleo familiar e vice-versa.
- **SC-005**: Um usuário consegue abrir a aba **Dossiê** e acionar o compartilhamento do resumo clínico completo do perfil ativo em menos de 10 segundos.
- **SC-006**: 100% dos fluxos de captura por câmera/arquivo (Exames e Carteirinha de Vacinação) exigem confirmação explícita de privacidade antes do processamento assistido e oferecem alternativa 100% manual sem perda de dados.

## Assumptions

- **Plataforma alvo da Fase 2:** Esta fase tem como foco exclusivo o aplicativo **Android** (geração de pacote executável/testável em emulador ou dispositivo físico Android). Suporte iOS não é requisito desta fase, embora a base compartilhada facilite sua adoção futura.
- **Dependência das rotas de extração da Fase 1:** A extração assistida de PDFs de exames, a importação da carteirinha de vacinação e o aceite seguro de convites familiares no modo nuvem reutilizam as rotas seguras já construídas na Fase 1 (configuráveis por endereço do servidor da aplicação Web).
- **Exclusões mantidas:** Continuam fora do escopo desta fase notificações push/alarmes nativos de horário de medicamentos, integração com SUS/RNDS, telemedicina, Upload em Lote de múltiplos PDFs simultâneos (mantido como diferencial Desktop) e interface de gestão do papel `caregiver`.
- **Idioma e localização:** Interface, datas, números e catálogos em Português do Brasil (`pt-BR`).
