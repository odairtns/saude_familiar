# Feature Specification: Fase 1 — Plataforma Web Completa e Núcleo de Saúde Familiar

**Feature Branch**: `001-fase-1-plataforma-web`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "especificação completa da Fase 1"

## Clarifications

### Session 2026-12-22

- Q: Como organizar os itens do menu lateral na versão Web Desktop? → A: 4 grupos enxutos (12 itens): *Início* (Dashboard); *Saúde* (Exames e Laudos, Medicações, Vacinas, Consultas, Cirurgias e Internações); *Família e Equipe* (Ficha do Perfil, Histórico Familiar, Especialistas, Núcleo Familiar); *Documentos e Conta* (Dossiê PDF, Privacidade/LGPD), mantendo Laboratórios acessível inline nos exames e na gestão da família.
- Q: Quais 5 opções fixas devem aparecer na barra de navegação inferior no celular? → A: **Início, Exames, Remédios, Dossiê, Mais** — com *Mais* reunindo Consultas, Vacinas, Especialistas, Cirurgias e Internações, Ficha do Perfil, Histórico Familiar, Núcleo Familiar e Privacidade/LGPD (mantendo o badge de vacinas pendentes visível no Dashboard).
- Q: Quais atalhos devem aparecer ao tocar no botão flutuante `+` (Ações Rápidas) no Dashboard? → A: 4 ações essenciais: Novo Exame (PDF/Manual), Nova Consulta, Nova Medicação e Nova Vacina.
- Q: Como os registros de Histórico Familiar devem ser vinculados aos perfis dentro do mesmo núcleo familiar? → A: Por perfil, com botão rápido "Copiar de outro perfil" para reutilizar antecedentes entre irmãos sem misturar linhagens de cônjuges.
- Q: Quais campos padronizados e forma de visualização adotar na tela de Histórico Familiar? → A: Seletor de condição pré-preenchida (Diabetes, Hipertensão, Cardiopatia, Câncer, Tireoide, Asma/Alergia, Autoimune, Hematológica, Neurológica, Saúde Mental + *Outra*), grau de parentesco pré-preenchido (com lado materno/paterno) e observações, exibidos agrupados por parentesco.
- Q: Como o Histórico Familiar deve aparecer na visão geral e nas exportações? → A: Resumo compacto clicável (condições principais/contador) na área secundária do Dashboard e na Ficha Completa do Perfil; seção dedicada agrupada por parentesco no Dossiê PDF; e inclusão integral na exportação JSON LGPD.
- Q: Como os dados desde a gravidez até o nascimento devem ser estruturados na Ficha Completa do Perfil infantil? → A: Em 2 sub-blocos com campos opcionais — *Gestação/Pré-Natal* (semanas de gestação, intercorrências gestacionais, observações do pré-natal) e *Parto e Nascimento* (tipo de parto pré-preenchido Normal/Cesárea/Fórceps, peso e comprimento ao nascer, perímetro cefálico, APGAR 1º/5º min, necessidade de UTI neonatal e triagens neonatais: pezinho, orelhinha, coraçãozinho e olhinho).
- Q: Como o sistema deve controlar se os dados gestacionais e perinatais ainda são relevantes conforme a criança cresce? → A: Preservar os dados permanentemente (nunca apagar) com interruptor explícito *"Incluir dados gestacionais/perinatais no resumo e no Dossiê PDF"* (ativo por padrão em `Criança`, com sugestão gentil não obrigatória de arquivamento a partir dos 12 anos); quando desativado, fica recolhido na Ficha Completa como *"Histórico Perinatal (Arquivado)"*, sai do Dossiê PDF e permanece incluído na exportação JSON LGPD.

### Session 2026-12-24 (Testes Manuais — Rodada 1)

- **Gráfico de biomarcadores:** além da faixa sombreada, exibir linhas horizontais tracejadas explícitas de limite mínimo e máximo (ajustando o eixo Y para sempre incluir as referências).
- **Modal de Exames:** corrigir sobreposição/corte no topo em telas menores, exibir cabeçalhos/larguras legíveis para `Ref. Mín` e `Ref. Máx`, tornar `Tipo de Exame Padronizado` opcional (incluindo opção *Painel / Múltiplos Exames*) e deixar ainda mais claro o aviso de simulação no Modo Demonstração.
- **Medicações:** adicionar campo discreto **Motivo / Indicação** exibido no subtítulo do card (junto à dosagem e prescritor), reservando o bloco destacado exclusivamente para Reações Adversas.
- **Vacinas:** adicionar importação assistida por imagem/PDF da carteirinha de vacinação (com aviso de privacidade e tela de conferência em lote de múltiplas doses) + edição de vacinas existentes.
- **Consultas:** adicionar exportação para calendário (**Google Calendar** e arquivo **`.ics`** para Outlook/Apple), botão de edição e renomear o rótulo para **"Anotações"**.
- **Cirurgias e Internações:** adicionar botão de edição e alterar *Complicações* e *Resumo de Alta* para campos multilinha (`textarea`) onde `Enter` quebra linha sem submeter o formulário.
- **Ficha do Perfil:** ao clicar em *Novo Perfil*, ocultar imediatamente o resumo de Histórico Familiar do perfil anteriormente selecionado.
- **Histórico Familiar:** adicionar botão de edição e exibir campo de texto livre ao selecionar `Outro` em Grau de Parentesco.
- **Especialistas:** adicionar botão de edição, incluir categoria/especialidades de **Odontologia / Dentista** (com registro `CRO`) e renomear *"Observações Pessoais"* para **"Observações"**.
- **Navegação:** exibir o botão flutuante `+` (Ações Rápidas) **apenas no Dashboard (`/`)**; mover **Laboratórios e Clínicas** para uma tela dedicada no grupo *Documentos e Conta* (e no menu *Mais* mobile).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Acesso, Núcleo Familiar e Perfis de Saúde (Priority: P1)

Como responsável por uma família, quero criar minha conta (ou testar imediatamente em Modo Demonstração), organizar um ou mais núcleos familiares com permissões claras para outros responsáveis e cadastrar os perfis de saúde de adultos e crianças com opções padronizadas, para manter os dados de cada membro separados, seguros e acessíveis a quem cuida da família.

**Why this priority**: É a fundação de identidade, segurança multi-tenant e estrutura de perfis sem a qual nenhum registro clínico pode ser armazenado ou compartilhado com segurança.

**Independent Test**: Pode ser testada integralmente criando uma conta (ou entrando no Modo Demonstração), criando um núcleo familiar, cadastrando um perfil infantil (com dados perinatais) e um adulto, alternando entre eles no seletor do topo e convidando um segundo usuário via código/link de convite com papel `editor` ou `viewer`.

**Acceptance Scenarios**:

1. **Given** um visitante na tela inicial sem conta configurada, **When** aciona "Entrar no Modo Demonstração", **Then** acessa imediatamente a plataforma populada com perfis e registros fictícios não sensíveis, sem precisar cadastrar credenciais.
2. **Given** um usuário autenticado, **When** cria um núcleo familiar e cadastra um perfil do tipo `Criança`, **Then** o formulário oferece listas pré-preenchidas para Parentesco, Sexo e Tipo Sanguíneo (todos os grupos ABO/Rh), além da seção específica de Dados Perinatais (semanas de gestação, parto, APGAR, peso/altura ao nascer e intercorrências).
3. **Given** um administrador de um núcleo familiar, **When** gera um código/link de convite definindo o papel (`admin`, `editor` ou `viewer`), **Then** outro usuário autenticado consegue aceitar o convite e passar a visualizar ou editar os dados daquele núcleo respeitando estritamente seu papel, sem jamais acessar dados de outros núcleos.

---

### User Story 2 - Dashboard "Modo Consulta Rápida" e Navegação Acessível (Priority: P1)

Como pai, mãe ou responsável dentro de um consultório médico, quero abrir o sistema em uma interface limpa e legível, alternar para o perfil do paciente em um toque e enxergar imediatamente o resumo clínico crítico (alergias, tipo sanguíneo, condições crônicas, medicações em uso, vacinas pendentes e últimos exames alterados), para responder com segurança e rapidez às perguntas do profissional de saúde.

**Why this priority**: Resolve a principal dor de uso real do aplicativo — consultar informações críticas em segundos durante um atendimento médico ou emergência.

**Independent Test**: Pode ser testada alternando entre dois perfis distintos no cabeçalho e verificando se todos os cards do dashboard (resumo clínico, alergias em destaque, medicações ativas, badge de vacinas pendentes e próximos compromissos) atualizam instantaneamente para refletir apenas o perfil selecionado, tanto em tema claro quanto em tema escuro.

**Acceptance Scenarios**:

1. **Given** um usuário autenticado com dois ou mais perfis cadastrados, **When** toca no avatar de outro membro no seletor global do topo, **Then** todo o dashboard e o contexto de navegação mudam imediatamente para o perfil escolhido.
2. **Given** um perfil com alergias graves, condições crônicas, medicações ativas e uma dose de vacina próxima/atrasada, **When** o usuário abre o Dashboard, **Then** visualiza o Card Fixo de Resumo Clínico com alergias em alto contraste, lista compacta de medicações ativas, badge passivo de vacinas pendentes e botão flutuante `+` com atalhos para registrar Exame, Consulta, Medicação ou Vacina.
3. **Given** um usuário usando a plataforma em ambiente claro ou escuro, **When** alterna a preferência de tema, **Then** a interface inicia em tema claro limpo por padrão e alterna suavemente para o modo escuro preservando legibilidade e contraste.

---

### User Story 3 - Exames, Laudos Unificados, Extração Assistida de PDFs e Gráficos de Evolução (Priority: P1)

Como usuário que acompanha exames recorrentes da família, quero centralizar exames laboratoriais, exames de imagem e laudos em um único módulo padronizado por tipo de exame, laboratório e médico solicitante, subir PDFs individualmente ou em lote, extrair automaticamente os biomarcadores com minha conferência antes de salvar e acompanhar a evolução histórica em gráficos com faixas de referência, para visualizar tendências sem digitação repetitiva.

**Why this priority**: É o maior diferencial de valor da V2 em relação à V1, eliminando a separação confusa entre exames e laudos e transformando PDFs estáticos em histórico comparável.

**Independent Test**: Pode ser testada anexando um PDF de exame laboratorial (ou lançando manualmente), conferindo e ajustando os biomarcadores extraídos na tela de revisão, vinculando tipo de exame, laboratório e médico cadastrados, e verificando o ponto plotado no gráfico de evolução com faixa sombreada de referência e filtros cruzados.

**Acceptance Scenarios**:

1. **Given** um usuário na tela de Exames e Laudos, **When** envia um PDF de exame e opta pela extração assistida após ler o aviso explícito de privacidade, **Then** o sistema sugere data, tipo de exame, laboratório e lista de biomarcadores normalizados (ex.: variações de TSH consolidadas como `TSH`) com valores, unidades e faixas de referência em uma tela de revisão obrigatória antes da gravação.
2. **Given** um usuário que prefere não usar extração assistida ou cujo PDF esteja ilegível, **When** escolhe preenchimento manual, **Then** consegue anexar o arquivo privado e registrar exame e biomarcadores manualmente com a mesma estrutura de dados.
3. **Given** múltiplos exames registrados ao longo do tempo para um perfil, **When** o usuário acessa a aba de Gráficos de Evolução e seleciona um biomarcador (ex.: TSH ou Ferritina), **Then** visualiza um gráfico temporal com faixa sombreada indicando limite mínimo e máximo de referência, destaque visual para valores fora da faixa e filtros por tipo de exame e laboratório.
4. **Given** um usuário na versão Desktop com vários PDFs históricos, **When** arrasta múltiplos arquivos na área de Upload em Lote, **Then** o sistema organiza uma fila de processamento permitindo revisar e salvar cada exame sequencialmente.

---

### User Story 4 - Controle de Medicações (com Reações Adversas) e Carteira de Vacinação (Priority: P2)

Como responsável pelo acompanhamento diário, quero registrar medicações separadas entre *Em Uso* e *Histórico* vinculando o médico prescritor e anotando reações adversas observadas, além de manter a carteira de vacinação com doses aplicadas, lote, fabricante e previsão de reforço, para nunca esquecer efeitos colaterais passados ou doses pendentes.

**Why this priority**: Cobre o acompanhamento contínuo e preventivo da rotina familiar com estrutura limpa e sem a complexidade desnecessária de alarmes invasivos.

**Independent Test**: Pode ser testada cadastrando uma medicação ativa vinculada a um médico cadastrado com uma reação adversa anotada, encerrando-a para confirmar a mudança para o histórico, e cadastrando duas vacinas (uma aplicada e outra com próxima dose futura) verificando o agrupamento e o badge no dashboard.

**Acceptance Scenarios**:

1. **Given** um usuário na tela de Medicações, **When** cadastra um medicamento informando nome, dosagem, frequência, período, médico prescritor (via seletor de profissionais) e reação adversa (ex.: "Causou sonolência nos primeiros 5 dias"), **Then** o medicamento aparece na aba *Em Uso*, no card do dashboard e exibe a seção de reações adversas diretamente no card.
2. **Given** uma medicação ativa que foi concluída, **When** o usuário informa a data de término ou marca como encerrada, **Then** ela passa para a aba *Histórico Completo* preservando todo o registro de reações adversas.
3. **Given** um usuário na Carteira de Vacinação, **When** registra uma vacina com dose, data de aplicação, lote, fabricante, próxima dose prevista e foto/PDF do comprovante, **Then** o módulo agrupa automaticamente doses *Pendentes/Próximas* no topo e *Aplicadas* abaixo, atualizando o indicador passivo no dashboard.

---

### User Story 5 - Diretório de Especialistas, Consultas, Cirurgias/Internações e Histórico Familiar (Priority: P2)

Como usuário que coordena múltiplos especialistas (médicos e terapeutas), quero manter um diretório único de profissionais com especialidades pré-preenchidas e acesso rápido ao contato, registrar consultas na linha do tempo, e manter telas dedicadas para Cirurgias/Internações e Histórico Familiar, reutilizando sempre os profissionais cadastrados em todo o sistema.

**Why this priority**: Centraliza a rede de cuidado multidisciplinar (pediatra, endócrino, hemato, otorrino, fono, fisio, TO) e preserva eventos críticos que todo médico pergunta em primeiras consultas.

**Independent Test**: Pode ser testada cadastrando um médico e um terapeuta usando as listas pré-preenchidas de especialidades, agendando uma consulta vinculada ao especialista, registrando uma cirurgia/internação com anexo e médico responsável (inclusive usando o cadastro rápido inline de profissional), e cadastrando uma condição hereditária no Histórico Familiar.

**Acceptance Scenarios**:

1. **Given** um usuário no Diretório de Especialistas, **When** cria um profissional selecionando a categoria *Médico* ou *Terapeuta*, **Then** o campo de especialidade exibe opções pré-preenchidas correspondentes à categoria (ex.: Pediatra, Endocrinologista, Hematologista, Otorrinolaringologista para médicos; Fisioterapia, Fonoaudiologia, Terapia Ocupacional, Psicologia para terapeutas), permitindo também informar uma especialidade personalizada.
2. **Given** um usuário preenchendo um formulário de Medicação, Exame/Laudo, Consulta ou Cirurgia/Internação, **When** abre o campo de médico/profissional, **Then** escolhe a partir dos profissionais já cadastrados na família (exibindo nome, especialidade e conselho) ou utiliza o atalho "+ Novo profissional" sem perder os dados já preenchidos no formulário.
3. **Given** um usuário acessando o menu principal, **When** navega para *Cirurgias e Internações* ou *Histórico Familiar*, **Then** encontra telas dedicadas com filtros e cadastros completos (incluindo anexos em cirurgias/internações e graus de parentesco pré-preenchidos no histórico familiar).

---

### User Story 6 - Exportação de Dossiê Clínico (PDF) e Privacidade/LGPD (Priority: P3)

Como responsável indo a uma primeira consulta com um novo especialista, quero gerar um Dossiê Clínico limpo e exportável em PDF com o resumo consolidado do paciente, além de contar com uma central de Privacidade para exportar todos os dados do perfil em formato portátil ou excluir definitivamente um perfil com segurança.

**Why this priority**: Fecha o ciclo de utilidade em consultas reais (compartilhar resumo pronto com o médico) e garante conformidade com a privacidade e controle total do titular sobre dados sensíveis.

**Independent Test**: Pode ser testada gerando e visualizando o Dossiê PDF de um perfil completo, baixando a exportação portátil completa (JSON) na tela de Privacidade e executando a exclusão definitiva de um perfil de teste após confirmação forte.

**Acceptance Scenarios**:

1. **Given** um perfil com dados clínicos cadastrados, **When** o usuário abre o módulo de Dossiê e aciona "Exportar PDF", **Then** é gerado um documento limpo e legível contendo ficha base (com dados perinatais se criança), alergias, condições crônicas, medicações ativas, últimas consultas, resumo de exames/biomarcadores, vacinas recentes, cirurgias/internações e histórico familiar.
2. **Given** um usuário na tela de Privacidade e LGPD, **When** aciona "Exportar Dados do Perfil", **Then** o sistema baixa um arquivo estruturado contendo todos os registros clínicos do perfil ativo e registra o evento na trilha de auditoria.
3. **Given** um administrador na tela de Privacidade, **When** solicita excluir um perfil de saúde e conclui a confirmação forte digitando o nome do perfil, **Then** o perfil, seus registros vinculados e seus arquivos anexados privados são removidos definitivamente em cascata.

---

### Edge Cases

- **Arquivo inválido ou excedendo limite:** Ao tentar anexar arquivo maior que 10 MB ou fora dos formatos aceitos (PDF, JPG, PNG, WebP), o sistema bloqueia o envio e exibe mensagem clara informando o limite e formatos aceitos.
- **PDF ilegível ou protegido por senha na extração assistida:** Quando a extração automática não consegue ler o documento ou encontra apenas parte dos biomarcadores, o sistema exibe aviso claro sem perder o arquivo anexado e permite completar ou corrigir todos os campos manualmente.
- **Recusa de privacidade para extração assistida:** Se o usuário optar por não enviar o PDF para processamento automatizado, o fluxo continua normalmente apenas com armazenamento privado do documento e cadastro manual.
- **Convite familiar expirado ou já utilizado:** Ao tentar aceitar um código/link expirado, inválido ou já usado, o sistema recusa o acesso com mensagem orientativa sem expor informações do núcleo familiar.
- **Proteção contra núcleo sem administrador:** O sistema impede que o único usuário com papel `admin` de um núcleo familiar seja rebaixado ou removido sem antes promover outro administrador ou excluir o núcleo.
- **Exclusão de profissional ou laboratório referenciado:** Se um profissional ou laboratório já vinculado a exames, consultas, medicações ou cirurgias for excluído do diretório, os registros clínicos existentes preservam o nome histórico salvo sem quebrar a visualização ou o Dossiê PDF.
- **Acesso cruzado ou não autorizado:** Um usuário autenticado que tente acessar diretamente um núcleo, perfil ou documento ao qual não pertence recebe recusa imediata sem vazamento de dados.
- **Transição de perfil infantil para adulto ou arquivamento perinatal:** Quando um perfil `Criança` atinge 12 anos ou é alterado para `Adulto`, os dados gestacionais e perinatais já registrados jamais são apagados — permanecem acessíveis em seção recolhida ("Histórico Perinatal (Arquivado)") e podem ser reativados a qualquer momento pelo responsável.
- **Oscilação de conectividade:** Ao perder temporariamente a conexão durante a consulta de dados já carregados, o usuário continua visualizando o histórico em cache e recebe indicação discreta de estado offline até a reconexão.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST permitir autenticação de usuários via conta Google ou e-mail/senha, além de oferecer entrada imediata em Modo Demonstração com dados fictícios não sensíveis.
- **FR-002**: O sistema MUST suportar múltiplos núcleos familiares por usuário e múltiplos membros por núcleo, com controle de permissões baseado nos papéis `admin`, `editor` e `viewer` (mantendo o papel `caregiver` previsto na estrutura de dados sem interface ativa nesta fase).
- **FR-003**: O sistema MUST permitir que um `admin` gere códigos/links de convite com prazo de validade para entrada de novos membros no núcleo familiar, sem depender de envio automático por servidor de e-mail externo.
- **FR-004**: O sistema MUST permitir cadastrar, editar e alternar entre múltiplos perfis de saúde (`Criança` ou `Adulto`) dentro de cada núcleo, exibindo seletor global fixo no topo da interface.
- **FR-005**: O formulário de perfil MUST oferecer opções pré-preenchidas para **Tipo Sanguíneo** (`A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`, `Não informado`), **Parentesco** e **Sexo**, além de seção estruturada de **Dados Gestacionais e Perinatais** (com campos opcionais divididos em *Gestação/Pré-Natal* — semanas de gestação, intercorrências gestacionais e observações do pré-natal — e *Parto e Nascimento* — tipo de parto pré-preenchido Normal/Cesárea/Fórceps, peso e comprimento ao nascer, perímetro cefálico, APGAR 1º/5º min, necessidade de UTI neonatal e triagens neonatais: pezinho, orelhinha, coraçãozinho e olhinho) disponível para perfis `Criança` (e preservada caso o perfil mude para `Adulto`).
- **FR-005a**: O perfil MUST incluir um controle explícito de relevância (*"Incluir dados gestacionais/perinatais no resumo e no Dossiê PDF"*), ativo por padrão para perfis `Criança` e com sugestão gentil não bloqueante de arquivamento a partir dos 12 anos; quando desativado, os dados NUNCA devem ser apagados, passando a ficar recolhidos na Ficha Completa como *"Histórico Perinatal (Arquivado)"*, omitidos do Dossiê PDF e mantidos integralmente na exportação JSON LGPD.
- **FR-006**: O Dashboard MUST operar em "Modo Consulta Rápida", exibindo para o perfil ativo: Card Fixo de Resumo Clínico (nome, idade, tipo sanguíneo, alergias em alto contraste, condições crônicas e acesso à ficha completa), lista de medicações ativas, badge passivo de vacinas pendentes/próximas, últimos biomarcadores fora da faixa, próximas consultas e ação rápida (`+`).
- **FR-006a**: O menu lateral na versão Web Desktop MUST organizar os 13 módulos em 4 grupos enxutos: *Início* (Dashboard); *Saúde* (Exames e Laudos, Medicações, Vacinas, Consultas, Cirurgias e Internações); *Família e Equipe* (Ficha do Perfil, Histórico Familiar, Especialistas, Núcleo Familiar); e *Documentos e Conta* (Dossiê PDF, Laboratórios e Clínicas, Privacidade/LGPD).
- **FR-006b**: A navegação inferior em telas móveis MUST exibir exatamente 5 itens fixos — **Início**, **Exames**, **Remédios**, **Dossiê** e **Mais** — onde *Mais* dá acesso organizado a Consultas, Vacinas, Especialistas, Cirurgias e Internações, Ficha do Perfil, Histórico Familiar, Núcleo Familiar, Laboratórios e Clínicas e Privacidade/LGPD.
- **FR-006c**: O botão flutuante `+` (Ações Rápidas) MUST ser exibido exclusivamente na página de Dashboard (`/`) para evitar conflito com os botões de cadastro das telas internas, oferecendo exatamente 4 atalhos essenciais: **Novo Exame (PDF/Manual)**, **Nova Consulta**, **Nova Medicação** e **Nova Vacina**.
- **FR-007**: O sistema MUST iniciar em tema claro limpo como padrão e permitir alternância para tema escuro, preservando a preferência do usuário.
- **FR-008**: O sistema MUST disponibilizar um Diretório Unificado de Profissionais contemplando as categorias `Médico`, `Terapeuta` e `Odontologia / Dentista`, com listas pré-preenchidas de especialidades filtradas por categoria (incluindo Pediatra, Endocrinologista, Hematologista, Otorrinolaringologista, Fisioterapia, Fonoaudiologia, Terapia Ocupacional, Psicologia, Dentista Clínico Geral, Odontopediatra, Ortodontista, entre outras, mais opção personalizada), tipo/número de registro profissional (CRM, CRP, CREFITO, CRFa, CRN, CRO, Outro), telefone/WhatsApp, endereço, avaliação e campo **"Observações"**.
- **FR-009**: Todas as telas que referenciam profissional de saúde (**Medicamentos**, **Exames e Laudos**, **Consultas** e **Cirurgias e Internações**) MUST utilizar um seletor unificado conectado aos profissionais cadastrados no núcleo, com opção de cadastrar um novo profissional inline sem perder o preenchimento atual.
- **FR-010**: O sistema MUST unificar exames laboratoriais, exames de imagem e laudos médicos em um único módulo de Exames e Laudos, permitindo classificação por categoria (`lab`, `imaging`, `clinical_report`), **Tipo de Exame** opcional (incluindo *Painel / Múltiplos Exames* para PDFs com vários exames combinados) e vínculo a **Laboratório/Clínica** padronizado (com sugestões iniciais e cadastro rápido inline).
- **FR-011**: O sistema MUST permitir upload privado individual e em lote (na visão Desktop, até 10 arquivos por lote processados sequencialmente com resiliência a falhas parciais por arquivo) de documentos (PDF, JPG, PNG, WebP até 10 MB) anexáveis a Exames/Laudos, Vacinas, Consultas, Medicações e Cirurgias/Internações.
- **FR-012**: O sistema MUST oferecer extração assistida de biomarcadores a partir de PDFs de exames, exibindo aviso explícito de privacidade antes do processamento (e indicação clara quando em Modo Demonstração simulado), normalizando variações de nomes contra um catálogo padrão de biomarcadores e apresentando obrigatoriamente uma tela de conferência com cabeçalhos legíveis (`Ref. Mín` e `Ref. Máx`) e edição manual antes de salvar no banco.
- **FR-013**: O sistema MUST suportar lançamento e edição 100% manuais de exames e biomarcadores como alternativa completa à extração assistida.
- **FR-014**: O módulo de Exames MUST exibir gráficos de linha temporal por biomarcador com faixa sombreada e linhas horizontais tracejadas explícitas de referência (`mínimo` e `máximo`, garantindo que o eixo Y englobe os limites), destaque visual para valores fora da faixa e filtros cruzados por tipo de exame e laboratório.
- **FR-015**: O módulo de Medicações MUST separar claramente registros *Em Uso* e *Histórico Completo*, vincular o médico prescritor cadastrado, oferecer um campo discreto de **Motivo / Indicação** exibido no cabeçalho/subtítulo do card (junto à dosagem e prescritor) e manter campo dedicado para registro de **Reações Adversas** em bloco visual separado.
- **FR-016**: O módulo de Carteira de Vacinação MUST registrar vacina, dose, data de aplicação, data prevista da próxima dose, lote, fabricante, local e comprovante anexo, agrupando registros em *Pendentes/Próximas* e *Aplicadas*, e MUST oferecer importação assistida a partir de foto/PDF da carteirinha de vacinação (com aviso de privacidade e tela de conferência para salvar múltiplas vacinas de uma vez).
- **FR-017**: O módulo de Consultas MUST manter a linha do tempo cronológica de atendimentos (agendados, concluídos e cancelados) vinculada ao profissional, motivo, campo **"Anotações"** (editável após o atendimento), anexos, exportação para **Google Calendar** e download de arquivo **`.ics`** (Outlook/Apple Calendar), exibindo também histórico de consultas dentro da ficha do profissional.
- **FR-018**: O sistema MUST oferecer duas telas dedicadas no menu principal: **Cirurgias e Internações** (unificando ambos os tipos com médico responsável, hospital, datas, campos multilinha para *Complicações* e *Resumo de Alta* onde `Enter` insere quebra de linha sem submeter o formulário, e anexos) e **Histórico Familiar** (condições hereditárias vinculadas ao perfil ativo com seletor de condição pré-preenchida + *Outra*, grau de parentesco pré-preenchido com lado materno/paterno + campo livre quando selecionado *Outro*, observações, agrupamento por parentesco e ação rápida "Copiar histórico familiar de outro perfil").
- **FR-018a**: O Histórico Familiar MUST integrar-se à visão geral exibindo um resumo compacto clicável (condições principais ou contador levando à tela completa) na área secundária do Dashboard e na Ficha Completa do Perfil (ocultando o resumo automaticamente quando o usuário aciona a criação de um novo perfil).
- **FR-019**: O sistema MUST gerar e exportar um **Dossiê Clínico em PDF** limpo e organizado para apresentação em consultas médicas, consolidando os dados essenciais do perfil ativo, incluindo uma seção dedicada de **Histórico Familiar** agrupada por grau de parentesco e respeitando o controle de relevância dos **Dados Gestacionais e Perinatais** (`FR-005a`).
- **FR-020**: O módulo de Privacidade e LGPD MUST exibir aviso claro sobre natureza organizacional e não diagnóstica da ferramenta, permitir exportação portátil completa dos dados do perfil ativo (JSON), manter trilha de auditoria de criação/edição/exclusão/exportação e permitir exclusão definitiva em cascata (incluindo anexos privados) mediante confirmação forte.
- **FR-021**: O sistema MUST impedir estritamente qualquer acesso cruzado entre núcleos familiares distintos, tanto para dados estruturados quanto para arquivos anexados privados.
- **FR-022**: O sistema MUST nunca exibir diagnósticos médicos, interpretações clínicas automáticas ou recomendações de tratamento em nenhuma tela, gráfico ou documento exportado.
- **FR-023**: Todos os módulos clínicos de cadastro (**Exames e Laudos**, **Medicações**, **Vacinas**, **Consultas**, **Cirurgias e Internações**, **Histórico Familiar** e **Especialistas**) MUST oferecer ação explícita de **edição** de registros existentes além de criação e exclusão, e todos os modais extensos MUST manter cabeçalho e rolagem interna acessíveis sem sobreposição com a barra superior.

### Key Entities *(include if feature involves data)*

- **Núcleo Familiar**: Agrupamento lógico que isola dados e define os membros autorizados e seus respectivos papéis (`admin`, `editor`, `viewer`, `caregiver` em standby).
- **Convite Familiar**: Token ou link temporário de uso único gerado por um administrador para ingressar outro usuário em um núcleo com papel pré-definido.
- **Perfil de Saúde**: Pessoa acompanhada no núcleo (`Criança` ou `Adulto`), contendo dados demográficos padronizados (parentesco, sexo, tipo sanguíneo), alergias, condições crônicas, contato de emergência e, para crianças, dados perinatais.
- **Profissional de Saúde**: Médico ou terapeuta vinculado ao núcleo, com categoria, especialidade padronizada, registro em conselho, contatos e observações.
- **Laboratório / Clínica**: Instituição padronizada no núcleo onde exames são realizados, permitindo cruzamento histórico e comparação de referências.
- **Exame / Laudo**: Registro unificado de exame laboratorial, exame de imagem ou laudo clínico, vinculado ao perfil, tipo de exame, laboratório e profissional solicitante/responsável.
- **Resultado de Biomarcador**: Valor numérico ou textual de um indicador extraído ou lançado em um exame, normalizado para um código padrão, com unidade, limites de referência e indicador de fora da faixa.
- **Medicação**: Registro de medicamento ativo ou encerrado de um perfil, vinculado ao médico prescritor, com dosagem, frequência, período e reações adversas observadas.
- **Vacina**: Registro de imunização com dose, data de aplicação, próxima dose prevista, lote, fabricante e local.
- **Consulta / Atendimento**: Evento cronológico com profissional de saúde, motivo, resumo de conduta e status.
- **Cirurgia / Internação**: Evento clínico crítico (`cirurgia` ou `internação`) com datas, hospital, profissional responsável, motivo, complicações e resumo.
- **Histórico Familiar**: Registro de condição de saúde hereditária (a partir de lista pré-preenchida ou personalizada) vinculada ao perfil ativo e a um grau de parentesco padronizado com indicação de lado materno/paterno, mais observações.
- **Documento Anexo**: Metadado polimórfico de arquivo privado (PDF ou imagem) associado a qualquer módulo clínico compatível.
- **Registro de Auditoria**: Evento rastreável de criação, atualização, exclusão ou exportação de dados sensíveis no núcleo.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um usuário no Modo Consulta Rápida consegue alternar de perfil e localizar alergias, tipo sanguíneo e medicações ativas em menos de 5 segundos (no máximo 2 interações a partir da abertura).
- **SC-002**: Um novo usuário consegue explorar a plataforma completa no Modo Demonstração em menos de 10 segundos sem preencher nenhum formulário de cadastro ou configuração técnica.
- **SC-003**: Um responsável consegue cadastrar um exame com PDF, revisar os biomarcadores sugeridos pela extração assistida e visualizar o novo ponto no gráfico de evolução em menos de 2 minutos.
- **SC-004**: 100% dos registros clínicos de exames, medicações, consultas e cirurgias/internações permitem vinculação consistente a profissionais cadastrados sem exigir redigitação manual do nome do médico.
- **SC-005**: Um usuário consegue gerar e baixar o Dossiê Clínico completo em PDF de um perfil em menos de 10 segundos com todas as seções clínicas preenchidas e legíveis para impressão.
- **SC-006**: 100% das tentativas de acesso cruzado entre núcleos familiares distintos ou acesso sem autenticação a documentos privados são bloqueadas sem exposição de dados.
- **SC-007**: A plataforma permanece disponível continuamente para consulta sem exigir reativação manual periódica por inatividade.

## Assumptions

- **Escopo da Fase 1:** Esta especificação cobre integralmente a plataforma Web responsiva (otimizada para Desktop e utilizável em navegadores móveis) e todo o núcleo de regras de negócio, catálogos e segurança compartilhados. O aplicativo Android nativo será especificado e construído na Fase 2 reutilizando integralmente o mesmo núcleo de dados e regras.
- **Início de base limpa:** A Fase 1 inicia com uma base de dados limpa (sem script de migração automática de dados reais da V1), acompanhada de dados fictícios ricos para o Modo Demonstração.
- **Exclusões explícitas de escopo:** Integrações com SUS/RNDS, laboratórios externos ou planos de saúde, notificações push/alarmes de horário de medicamentos, telemedicina e interface de gerenciamento para a persona `caregiver` estão fora do escopo desta fase.
- **Disponibilidade da extração assistida:** A extração automática de PDFs depende de conectividade ativa no momento do upload; na ausência de rede ou caso o usuário recuse o envio por privacidade, o lançamento manual permanece integralmente funcional.
- **Idioma e localização:** A interface, catálogos pré-preenchidos (especialidades, conselhos, laboratórios sugeridos, tipos de exame) e formatos de data/número seguem o padrão Português do Brasil (`pt-BR`).
