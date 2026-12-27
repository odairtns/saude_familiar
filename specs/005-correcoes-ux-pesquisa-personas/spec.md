# Feature Specification: Correções de Bugs e Melhorias de UX da Rodada de Pesquisa com 6 Personas

**Feature Branch**: `005-correcoes-ux-pesquisa-personas`  
**Created**: 2026-12-27  
**Status**: Draft  
**Input**: Relatório consolidado e 6 relatórios individuais da rodada `2026-12-27_17-09` de testes de usabilidade Web (Desktop `1440x900` e Mobile `390x844`) em `https://saudefamiliarprd.vercel.app/login`.

## Contexto e Motivação

A primeira rodada de testes sintéticos com 6 personas (Marina Costa, Roberto Almeida, Tereza Oliveira, Camila Ferreira, Fernanda Ribeiro e Thiago Nogueira) registrou alto valor percebido (3,83/5), mas baixa intenção de adoção (33% — 2 de 6) devido a bugs críticos na autenticação/onboarding, lacunas de governança para guarda compartilhada, barreiras de letramento digital, omissões na prévia do Dossiê PDF e falhas de layout/renderização em desktop e mobile.

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Entrada Confiável, Redirecionamento Imediato e Identidade Real (Priority: P0)
Como usuário criando conta ou fazendo login por e-mail/senha no desktop ou mobile, quero ser redirecionado imediatamente para o aplicativo com meu **Nome completo** refletido no núcleo familiar e mensagens de erro claras em português, sem sessão residual pré-logada e com acesso a Termos de Uso, Política de Privacidade e recuperação de senha.

**Acceptance Scenarios**:
1. **Given** usuário acessa `/login` em sessão limpa, **When** preenche Nome completo, E-mail e Senha e clica em `Criar Conta`, **Then** o sistema cria a conta, persiste `displayName` antes de inicializar o núcleo, nomeia o núcleo como `Família de <Primeiro Nome>` (ou `<Primeiro Nome>` para uso individual) e redireciona automaticamente para `/` sem limpar o formulário na mesma tela.
2. **Given** e-mail já cadastrado ou senha inválida, **When** usuário submete o formulário, **Then** exibe mensagem amigável em português (nunca exceção crua `Firebase: Error (...)`), e limpa o erro ao alternar entre Login e Cadastro.
3. **Given** usuário na tela `/login`, **When** visualiza o formulário, **Then** encontra botão "mostrar/ocultar senha", link `Esqueci minha senha` funcional, links para `Termos de Uso` e `Política de Privacidade`, hierarquia visual equilibrada entre acesso real e Modo Demonstração, divisor coerente no modo cadastro e rodapé legível sem corte em `1440x900`.

### User Story 2 — Onboarding Inclusivo e Formulário Inicial Enxuto (Priority: P1)
Como adulto sem filhos, cuidador de pais idosos, pessoa idosa ou mãe com pressa no celular, quero escolher o contexto inicial do perfil (`Titular / Uso pessoal`, `Adulto / Idoso` ou `Criança / Adolescente`) sem campos gestacionais/perinatais abertos por padrão, e ter CTAs claros logo após salvar.

**Acceptance Scenarios**:
1. **Given** usuário novo acessa `/perfil` para criar o primeiro perfil, **When** a tela abre, **Then** escolhe primeiro o tipo de perfil (`Meu perfil (Adulto)`, `Familiar Adulto / Idoso`, `Criança / Adolescente`), sem pré-selecionar `Criança / Pediátrico` + `Filho(a)` com 16 campos perinatais expandidos.
2. **Given** usuário cria um perfil infantil, **When** visualiza `/perfil`, **Then** a seção `Dados Gestacionais e Perinatais` inicia recolhida (colapsada) como bloco opcional expansível, e o subtítulo da página se adapta ao tipo de perfil selecionado.
3. **Given** usuário salva a ficha do perfil, **When** o salvamento conclui, **Then** o banner de sucesso exibe botões de próximo passo (`Ir para Consulta Rápida` e `Adicionar outro perfil`) ao lado da confirmação.

### User Story 3 — Governança, Compartilhamento Seguro e Auditoria Rastreável (Priority: P1)
Como responsável em guarda compartilhada ou cuidador familiar, quero que convites iniciem como `Leitor` com aviso claro de escopo, poder mover um perfil para outro núcleo isolado, consultar uma Trilha de Auditoria em português com autor, data/hora exata e resumo legível da alteração, e poder excluir minha conta completa.

**Acceptance Scenarios**:
1. **Given** administrador acessa `/familia`, **When** abre `Convidar Responsável`, **Then** o papel padrão selecionado é `Leitor (apenas visualizar e exportar)`, há aviso explícito de que o convite dá acesso a todos os perfis do núcleo atual, e existe ação `Mover perfil para outro núcleo` para isolar fichas pessoais.
2. **Given** único administrador visualiza sua própria linha em `/familia`, **When** tenta alterar o próprio papel, **Then** o seletor está protegido/desabilitado com explicação para evitar perda acidental de administração.
3. **Given** usuário acessa `/privacidade`, **When** visualiza a Trilha de Auditoria, **Then** cada registro exibe em português humano o **nome/e-mail do autor**, **data e hora (`DD/MM/AAAA HH:mm`)** e **resumo legível da ação** (sem IDs técnicos crus ou verbos em inglês).
4. **Given** usuário deseja encerrar o uso da plataforma, **When** acessa `/privacidade`, **Then** encontra seção dedicada de `Exclusão Completa da Conta` com confirmação explícita.

### User Story 4 — Contexto do Paciente, Dossiê PDF Completo/Configurável e Rotina Clínica (Priority: P1)
Como cuidador de múltiplos pacientes ou mãe de criança em terapias contínuas, quero ver o nome do paciente ativo e suas alergias nos formulários clínicos, exportar/visualizar um Dossiê PDF completo e configurável (sem flash de "0 medicações"), registrar última dose em medicações e agendar consultas recorrentes.

**Acceptance Scenarios**:
1. **Given** usuário abre formulários/modais em `/medicacoes`, `/exames` e `/cirurgias-internacoes`, **When** preenche um registro, **Then** o cabeçalho exibe explicitamente `Para: <Nome do Perfil Ativo>` e `/medicacoes` exibe banner com as alergias conhecidas do paciente.
2. **Given** usuário acessa `/dossie`, **When** os dados estão carregando, **Then** exibe estado de carregamento (skeleton/spinner) em vez de `Medicações em uso (0)`; após carregar, exibe checkboxes para selecionar seções (incluindo Cirurgias/Internações, Vacinas, Consultas/Terapias e Especialistas vinculados) refletidos na prévia e no PDF.
3. **Given** usuário em `/medicacoes` com medicação ativa, **When** clica em `Registrar dose aplicada`, **Then** grava e exibe data, hora e nome do responsável pela última dose aplicada.
4. **Given** usuário em `/consultas` agenda terapia semanal/quinzenal/mensal, **When** seleciona recorrência e quantidade de sessões, **Then** o sistema cria as sessões recorrentes automaticamente.

### User Story 5 — Acessibilidade para Baixo Letramento Digital, Gráficos e Polimento Visual (Priority: P2)
Como usuário iniciante/idoso no celular ou usuário analítico no desktop, quero linguagem acessível com rótulos claros nos ícones principais, cabeçalho mobile sem overflow horizontal, gráficos de evolução bem dispostos e legíveis, e navegação sem artefatos visuais.

**Acceptance Scenarios**:
1. **Given** usuário em viewport mobile `390x844`, **When** navega com 2+ perfis, **Then** não ocorre barra de rolagem horizontal no cabeçalho (nome do núcleo truncado com ellipsis), o botão `+` não sobrepõe o card inferior, e os inputs de `/familia` e `/especialistas` ficam alinhados sem corte.
2. **Given** usuário acessa `/exames` -> `Indicadores e Gráficos` em `1440x900`, **When** visualiza os gráficos, **Then** os 3 filtros ficam em linha horizontal, o eixo Y usa números arredondados legíveis e a linha de evolução renderiza imediatamente no SVG; além disso, deixar `Tipo de Exame` opcional não grava badge literal `(Opcional)`.
3. **Given** usuário acessa o aplicativo em qualquer rota, **When** navega pela sidebar desktop ou telas principais, **Then** apenas 1 item fica ativo na sidebar, o contador `0` em exames alterados usa estilo neutro/verde (não vermelho), o input de arquivo respeita o Modo Escuro, e os termos/ícones principais têm rótulos claros e consistentes em português simples.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001 (Auth & Redirecionamento)**: `signUpWithEmail` e `signInWithEmail` DEVEM atualizar o estado de sessão sincronizadamente (incluindo `displayName` via `updateProfile` ANTES da criação do núcleo familiar) para que `/login` redirecione de forma determinística para `/`. Erros Firebase Auth DEVEM ser mapeados para mensagens amigáveis em português e limpos ao alternar entre modos.
- **FR-002 (Segurança & Legal na Entrada)**: `/login` DEVE oferecer botão mostrar/ocultar senha, fluxo `Esqueci minha senha` (`sendPasswordResetEmail`), links para páginas públicas `/termos` e `/privacidade-politica`, hierarquia visual priorizando entrada/cadastro sobre Modo Demonstração, e texto de divisor contextual (`ou crie sua conta` no cadastro).
- **FR-003 (Nome do Núcleo & Cabeçalho Mobile)**: O núcleo inicial DEVE usar o primeiro nome de `displayName` informado no cadastro (fallback para e-mail apenas se vazio). O `ProfileSwitcher` DEVE aplicar `truncate` e layout responsivo sem overflow horizontal indesejado em `390x844`, evitando piscada dupla nas pílulas de perfil.
- **FR-004 (Onboarding Inclusivo em `/perfil`)**: O cadastro de novo perfil DEVE oferecer seleção explícita inicial (`Meu perfil (Adulto)`, `Familiar Adulto / Idoso`, `Criança / Adolescente`), manter `Dados Gestacionais e Perinatais` recolhido por padrão em novos perfis infantis, adaptar o subtítulo dinamicamente e exibir CTAs `Ir para Consulta Rápida` e `Adicionar outro perfil` junto ao feedback de salvamento.
- **FR-005 (Governança de Convites e Migração de Perfil)**: Em `/familia`, o papel padrão de convite DEVE ser `viewer` (`Leitor`), com aviso explícito de que o convite compartilha todos os perfis do núcleo. Deve existir ação `Mover perfil para outro núcleo` (movendo perfil e seus registros clínicos/documentos entre núcleos onde o usuário é `admin`), além de proteção contra auto-rebaixamento do único `admin`.
- **FR-006 (Trilha de Auditoria Humana & Exclusão de Conta)**: `AuditLog` DEVE armazenar `actorName`, `actorEmail` e `summary` legível; `/privacidade` DEVE exibir autor, data+hora (`DD/MM/AAAA HH:mm`) e descrição em português (sem códigos crus), além de oferecer exclusão definitiva da conta do usuário (com confirmação forte).
- **FR-007 (Contexto do Paciente & Alergias)**: Formulários/modais em `/medicacoes`, `/exames` e `/cirurgias-internacoes` DEVEM exibir badge/título com o nome do paciente ativo (`Para: <Nome>`). `/medicacoes` DEVE exibir banner persistente com as alergias do paciente ativo.
- **FR-008 (Dossiê Clínico Completo, Configurável e Sem Flash)**: `/dossie` DEVE exibir estado de carregamento antes de renderizar contadores, permitir selecionar via checkboxes quais blocos entram na prévia e no PDF, e incluir na prévia + PDF: Cirurgias e Internações, Vacinas, Consultas/Terapias e Especialistas vinculados.
- **FR-009 (Check-in de Última Dose & Recorrência de Consultas)**: `/medicacoes` DEVE permitir registrar check-in rápido de última dose (`lastDoseTakenAt`, `lastDoseRecordedBy`) em medicações ativas. `/consultas` DEVE suportar criação recorrente (`weekly`, `biweekly`, `monthly` por N ocorrências, até 24).
- **FR-010 (Gráficos de Evolução & Tag Opcional de Exames)**: `.input-field` DEVE respeitar `@layer components` permitindo filtros em linha horizontal no desktop; o eixo Y de `BiomarkerChart` DEVE usar domínio arredondado legível e `<Line isAnimationActive={false}>`; exames sem tipo selecionado não DEVEM exibir badge literal `Painel / Múltiplos Exames (Opcional)`.
- **FR-011 (Acessibilidade, Microcopy e Polimento Visual)**: Unificar nomenclatura (`Medicações` / `Remédios`), simplificar jargões técnicos mantendo clareza (ex.: `Exames Alterados`, `Resumo para Consulta (Dossiê)`, `Salvar na agenda (.ics)`), adicionar rótulos curtos/visíveis em ações críticas (`Tema`, `Sair`, `Editar`, `Excluir`), corrigir contraste de textos auxiliares, usar badge neutro/verde para `0` exames alterados, adicionar CTAs nos empty states do Dashboard, estilizar input `file` no Modo Escuro, garantir exclusividade do item ativo na sidebar e ajustar espaçamento do FAB `+` e inputs mobile.

## Success Criteria *(mandatory)*

- **SC-001**: Cadastro e login por e-mail no desktop (`1440x900`) e mobile (`390x844`) redirecionam para `/` em 100% das tentativas válidas, exibindo o nome completo cadastrado no núcleo e zero exceções cruas do Firebase na UI.
- **SC-002**: Zero overflow horizontal no cabeçalho mobile (`390x844`) mesmo com nomes longos e múltiplos perfis.
- **SC-003**: 100% dos eventos na Trilha de Auditoria exibem autor, data/hora (`HH:mm`) e descrição legível em português.
- **SC-004**: `npm run typecheck`, `npm test` (core + web + mobile) e `npm run build` passam sem erros.
