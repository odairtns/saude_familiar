# Feature Specification: Linhagem (Ramo Materno / Paterno) no Histórico Familiar

**Feature Branch**: `004-linhagem-historico-familiar`

**Created**: 2026-12-26

**Status**: Draft

**Input**: User description: "No histórico familiar, precisa ser incluída uma nova funcionalidade ou opção para falar de qual ramo da família é, se é do pai ou da mãe. Por exemplo, se eu falo que o avô teve hipertensão, o avô materno ou paterno. Ficou faltando essa informação que é muito importante."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Informar e Editar o Ramo da Família (Materno / Paterno) no Cadastro de Histórico Familiar (Priority: P1)

Como responsável registrando antecedentes de saúde de um familiar (por exemplo, hipertensão do avô, diabetes de um primo ou cardiopatia da bisavó), quero selecionar explicitamente de qual ramo da família vem aquele parente (**Lado Materno (Mãe)**, **Lado Paterno (Pai)** ou **Não se aplica / Direto**), tanto na plataforma Web quanto no aplicativo Android, para que o médico saiba exatamente a origem familiar daquela condição.

**Why this priority**: Em consultas médicas e pediátricas, distinguir se um antecedente hereditário vem do lado materno ou paterno é informação clínica organizacional essencial — especialmente para avós, tios, primos e bisavós.

**Independent Test**: Pode ser testada abrindo o módulo **Histórico Familiar** (na Web e no Android), cadastrando um antecedente para "Avô" ou "Outro (Bisavô)" selecionando explicitamente o ramo **Lado Paterno (Pai)** ou **Lado Materno (Mãe)**, salvando, editando o ramo posteriormente e confirmando que a informação persiste nos dois ambientes.

**Acceptance Scenarios**:

1. **Given** um usuário abrindo o formulário de cadastro ou edição de um item de Histórico Familiar (Web ou Android), **When** observa os campos do formulário, **Then** encontra uma opção explícita e visível para selecionar o **Ramo da Família** com as escolhas: **Lado Materno (Mãe)**, **Lado Paterno (Pai)** e **Não se aplica / Direto**.
2. **Given** um usuário escolhendo um grau de parentesco que já implica um ramo (como *Mãe*, *Avó Materna*, *Avô Materno*, *Tio(a) Materno(a)* ou *Pai*, *Avô Paterno*, *Avó Paterna*, *Tio(a) Paterno(a)*), **When** seleciona esse parentesco, **Then** o sistema pré-seleciona automaticamente o ramo correspondente (**Lado Materno** ou **Lado Paterno**), economizando toques e mantendo consistência.
3. **Given** um usuário escolhendo um parentesco genérico ou personalizado (como *Outro* → *"Bisavô"* ou *"Primo"*), **When** escolhe **Lado Materno (Mãe)** ou **Lado Paterno (Pai)** e salva, **Then** o registro passa a exibir claramente o parentesco junto ao ramo selecionado (ex.: *"Bisavô — Lado Paterno"*).

---

### User Story 2 - Visualizar, Filtrar e Agrupar por Ramo da Família (Materno / Paterno) (Priority: P1)

Como responsável consultando o histórico familiar durante uma consulta, quero ver de relance quais antecedentes pertencem ao **Lado Materno (Mãe)** e quais pertencem ao **Lado Paterno (Pai)**, podendo filtrar a lista por ramo da família sem perder o agrupamento claro por parentesco.

**Why this priority**: Facilita a leitura rápida durante a anamnese médica, quando o profissional pergunta separadamente pelo histórico da família da mãe e da família do pai.

**Independent Test**: Pode ser testada cadastrando antecedentes maternos, paternos e de família direta (ex.: irmão) no mesmo perfil, alternando o filtro de ramo (**Todos**, **Lado Materno**, **Lado Paterno**, **Direto / Outros**) e confirmando que os cards exibem o selo de ramo de forma clara e sem redundância confusa.

**Acceptance Scenarios**:

1. **Given** um perfil com registros de Histórico Familiar nos lados materno e paterno, **When** o usuário abre a tela **Histórico Familiar** (Web e Android), **Then** cada grupo/registro identifica claramente o ramo da família (ex.: selo *Lado Materno* / *Lado Paterno*) e oferece filtro rápido por ramo (**Todos**, **Lado Materno**, **Lado Paterno**).
2. **Given** registros legados cadastrados antes desta melhoria (sem o campo de ramo preenchido explicitamente), **When** o usuário abre o Histórico Familiar ou o Dossiê, **Then** o sistema infere automaticamente o ramo quando o grau de parentesco já contém "Materno(a)"/"Mãe" ou "Paterno(a)"/"Pai", e trata demais casos legados como "Não informado / Direto" sem perda ou erro de exibição.

---

### User Story 3 - Ramo da Família no Dossiê PDF, Resumo do Dashboard e Cópia entre Irmãos (Priority: P2)

Como responsável compartilhando o Dossiê Clínico ou copiando o histórico familiar de um filho para um irmão, quero que a informação de ramo (**Lado Materno** / **Lado Paterno**) seja exibida no resumo do Dashboard, incluída de forma organizada no Dossiê PDF (Web e Android) e preservada integralmente ao copiar antecedentes entre perfis de irmãos.

**Why this priority**: Garante que a informação cadastrada apareça onde ela é realmente lida pelos médicos (Dashboard e Dossiê PDF) e evita retrabalho em famílias com mais de um filho.

**Independent Test**: Pode ser testada visualizando o resumo no Dashboard, gerando o Dossiê PDF (Web e Android) e acionando "Copiar histórico familiar de outro perfil", confirmando que o ramo da família é preservado sem duplicatas.

**Acceptance Scenarios**:

1. **Given** um perfil com antecedentes de lado materno e paterno, **When** o usuário gera o **Dossiê PDF** (na Web ou no Android), **Then** o bloco de Histórico Familiar exibe o ramo da família de forma legível (ex.: agrupado ou rotulado como *Lado Materno* e *Lado Paterno*).
2. **Given** dois perfis de irmãos no mesmo núcleo familiar, **When** o usuário usa a ação "Copiar histórico familiar de outro perfil", **Then** todos os itens copiados preservam o ramo da família original e a detecção de duplicatas considera condição + parentesco + ramo (evitando confundir "Bisavô Materno" com "Bisavô Paterno").

---

### Edge Cases

- **Registros já existentes sem ramo salvo:** Itens salvos antes desta atualização continuam abrindo e sendo editados normalmente; se o parentesco for *Avô Materno*, *Avó Paterna*, *Mãe*, *Pai*, *Tio(a) Materno(a)* ou *Tio(a) Paterno(a)*, o ramo é inferido automaticamente para exibição e pré-preenchido ao editar.
- **Parentesco direto sem lado específico (ex.: Irmão(ã)):** O usuário pode selecionar **Não se aplica / Direto** sem ser forçado a escolher pai ou mãe.
- **Mesma condição em parentes equivalentes de ramos diferentes (ex.: Hipertensão no *Outro: Bisavô* do Lado Materno e Hipertensão no *Outro: Bisavô* do Lado Paterno):** O sistema permite cadastrar ambos e NÃO os considera duplicados na cópia entre irmãos, pois pertencem a ramos distintos.
- **Edição de registro existente:** Alterar o ramo de um registro já salvo atualiza imediatamente a visualização agrupada, o Dashboard e o Dossiê PDF.
- **Papel somente leitura (`viewer`):** Usuários `viewer` conseguem filtrar e visualizar o ramo da família normalmente, sem exibir botões de criação/edição/exclusão.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Cada registro de **Histórico Familiar** MUST suportar um atributo estruturado de **Ramo da Família (Linhagem)** com os valores padronizados: **Lado Materno (Mãe)**, **Lado Paterno (Pai)** e **Não se aplica / Direto** (opcional para retrocompatibilidade com registros antigos).
- **FR-002**: Os formulários de criação e edição de Histórico Familiar na plataforma Web e no aplicativo Android MUST apresentar seletor explícito e visível de **Ramo da Família**, com rótulo claro acima do campo.
- **FR-003**: Ao selecionar um grau de parentesco cujo ramo é conhecido (*Mãe*, *Avô Materno*, *Avó Materna*, *Tio(a) Materno(a)* → **Lado Materno**; *Pai*, *Avô Paterno*, *Avó Paterna*, *Tio(a) Paterno(a)* → **Lado Paterno**; *Irmão(ã)* → **Não se aplica / Direto**), o formulário MUST pré-selecionar automaticamente o ramo correspondente, permitindo ao usuário ajustar livremente (especialmente em *Outro*, como *Bisavô* ou *Primo*).
- **FR-004**: O sistema MUST manter retrocompatibilidade total com registros existentes que não possuem o campo de ramo gravado, inferindo o ramo automaticamente na leitura quando o grau de parentesco indicar lado materno ou paterno.
- **FR-005**: A tela de **Histórico Familiar** (Web e Android) MUST exibir claramente o ramo da família em cada grupo/item e oferecer filtro rápido por ramo (**Todos**, **Lado Materno**, **Lado Paterno**, **Direto / Outros**).
- **FR-006**: O resumo de Histórico Familiar no **Dashboard** e a exportação do **Dossiê PDF** (Web e Android) MUST exibir o ramo da família junto aos antecedentes de forma clara e sem redundância confusa (evitando textos duplicados como *"Avô Materno (Lado Materno)"*).
- **FR-007**: A funcionalidade de **copiar histórico familiar de outro perfil** MUST preservar o ramo da família de cada registro copiado e considerar a combinação `(condição + parentesco + ramo)` ao evitar duplicatas.
- **FR-008**: A inclusão do campo de ramo da família MUST preservar integralmente o escopo estritamente organizacional (sem diagnóstico clínico ou cálculo de risco genético).

### Key Entities *(include if feature involves data)*

- **Histórico Familiar (`FamilyHistoryItem`)**: Entidade existente de antecedente de saúde familiar, enriquecida com o atributo opcional padronizado de **Ramo da Família / Linhagem** (*Lado Materno*, *Lado Paterno* ou *Não se aplica / Direto*), mantendo compatibilidade com dados salvos anteriormente e com exportação portátil LGPD.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um usuário consegue registrar um antecedente familiar especificando condição, parentesco e ramo da família (**Lado Materno** ou **Lado Paterno**) em menos de 15 segundos tanto na Web quanto no Android.
- **SC-002**: 100% dos registros existentes sem ramo explícito continuam legíveis sem erro, com inferência automática correta para parentescos maternos/paternos.
- **SC-003**: 100% dos locais de leitura do Histórico Familiar (tela dedicada, filtro por ramo, resumo do Dashboard, Dossiê PDF Web e Dossiê PDF Android) refletem consistentemente o ramo da família sem textos duplicados.
- **SC-004**: A cópia de histórico familiar entre irmãos preserva 100% dos ramos informados e distingue corretamente registros equivalentes de ramos diferentes (ex.: bisavô materno vs. bisavô paterno).

## Assumptions

- **Catálogo de graus de parentesco mantido e compatível:** Os graus pré-preenchidos já existentes (*Pai*, *Mãe*, *Irmão(ã)*, *Avô Materno*, *Avó Materna*, *Avô Paterno*, *Avó Paterna*, *Tio(a) Materno(a)*, *Tio(a) Paterno(a)* e *Outro*) permanecem suportados, podendo também ser complementados ou usados em conjunto com o novo seletor de ramo sem quebrar registros já salvos.
- **Paridade obrigatória Web + Android:** A melhoria será aplicada no núcleo compartilhado e refletida simultaneamente na Web e no aplicativo Android.
- **Escopo estritamente organizacional:** O ramo da família serve apenas para organização e clareza na anamnese médica; não será adicionado nenhum cálculo de risco hereditário ou interpretação clínica.
