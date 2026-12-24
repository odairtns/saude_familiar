# Feature Specification: Fase 3 — Testes Integrados, Prontidão Operacional e Preparo de Publicação Gratuita

**Feature Branch**: `003-fase-3-producao-qualidade`

**Created**: 2026-12-24

**Status**: Draft

**Input**: User description: "Fase 3"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Verificação Integrada de Qualidade e Isolamento Multi-Família (Priority: P1)

Como responsável pela plataforma familiar, quero executar uma suíte unificada de validação antes de colocar o sistema em uso real para garantir que o isolamento entre núcleos familiares, as permissões por papel (`admin`, `editor`, `viewer`), a consistência dos registros clínicos entre Web e aplicativo móvel, a exportação do Dossiê e a portabilidade/exclusão LGPD funcionem sem regressões.

**Why this priority**: Dados de saúde familiar são altamente sensíveis; validar automaticamente segurança, isolamento de dados e fluxos críticos antes do uso com dados reais previne vazamentos e perda de histórico.

**Independent Test**: Pode ser testada executando o comando único de verificação integrada do projeto e confirmando que todos os cenários de isolamento multi-família, permissões por papel, fluxos clínicos completos (cadastro, edição, Dossiê, agenda e exclusão em cascata) e validação de build passam sem erros.

**Acceptance Scenarios**:

1. **Given** dois núcleos familiares distintos cadastrados no ambiente de verificação, **When** um membro da Família A tenta consultar, editar ou excluir perfis, exames ou documentos da Família B, **Then** todas as operações são bloqueadas de forma consistente.
2. **Given** um membro com papel somente leitura (`viewer`) em um núcleo familiar, **When** tenta criar, alterar ou excluir registros clínicos ou convites, **Then** o sistema bloqueia a modificação e mantém os dados intactos.
3. **Given** um perfil com histórico completo (ficha com dados gestacionais/perinatais, exames com biomarcadores, medicações com motivo e reações, vacinas, consultas, cirurgias e histórico familiar agrupado), **When** a verificação integrada executa a rotina de exportação portátil e de exclusão definitiva em cascata, **Then** o pacote exportado contém todos os registros do perfil e a exclusão remove integralmente todos os vínculos e registra o evento na trilha de auditoria.

---

### User Story 2 - Preparo e Guia Guiado de Publicação em Camada Gratuita (Priority: P1)

Como administrador familiar sem equipe dedicada de infraestrutura, quero um guia operacional passo a passo e uma verificação automatizada de prontidão de ambiente para publicar a plataforma Web, ativar o armazenamento seguro na nuvem (com alertas de controle de gastos) e habilitar a extração assistida de exames/carteirinhas sem expor credenciais sensíveis e sem risco de hibernação por inatividade.

**Why this priority**: Resolve a dor principal que motivou a nova versão do aplicativo — manter a plataforma disponível continuamente em camada gratuita, sem precisar reativar manualmente o banco de dados.

**Independent Test**: Pode ser testada executando o verificador de prontidão de ambiente (com variáveis ausentes e completas) e seguindo o checklist de publicação para validar que nenhuma chave privada é exposta ao cliente e que todos os serviços gratuitos (autenticação, banco contínuo, armazenamento privado de arquivos e serviço de extração assistida) ficam operacionais.

**Acceptance Scenarios**:

1. **Given** um administrador preparando o ambiente pela primeira vez com variáveis de configuração incompletas, **When** executa a verificação de prontidão de ambiente, **Then** recebe um diagnóstico claro indicando exatamente quais configurações faltam e quais são obrigatórias versus opcionais, sem expor valores secretos nos logs.
2. **Given** o guia de publicação gratuita, **When** o administrador segue as etapas na ordem indicada (autenticação, regras de isolamento, limite de 10 MB para arquivos privados, alerta de orçamento e chave do serviço de extração apenas no servidor), **Then** consegue publicar a plataforma Web e autenticar sua conta real em menos de 30 minutos.
3. **Given** a plataforma publicada em produção gratuita, **When** um usuário envia um exame para extração assistida ou aceita um convite familiar, **Then** a operação é autenticada no servidor com a identidade do usuário e rejeita requisições sem autenticação válida.

---

### User Story 3 - Empacotamento e Distribuição Familiar do Aplicativo Android (Priority: P1)

Como administrador familiar, quero gerar um pacote instalável do aplicativo Android conectado ao ambiente publicado da plataforma Web e instalá-lo nos celulares da minha família, garantindo que login real, sincronização bidirecional Web ↔ Android, leitura offline e compartilhamento de Dossiê PDF funcionem no dispositivo físico.

**Why this priority**: Permite abandonar o modo de testes locais e usar o aplicativo Android diretamente no dia a dia em consultórios e emergências.

**Independent Test**: Pode ser testada validando a configuração do pacote Android (identificador do app, permissões mínimas necessárias, endereço do servidor publicado e ícone/tela inicial), gerando o pacote instalável de prévia e executando o roteiro de aceitação em dispositivo Android físico (login, criação de registro no celular visível na Web, leitura em modo avião e compartilhamento de PDF).

**Acceptance Scenarios**:

1. **Given** o ambiente publicado e as variáveis públicas do aplicativo móvel configuradas, **When** o administrador executa a verificação de pré-empacotamento Android, **Then** o sistema confirma que a configuração do aplicativo, ícones, permissões e conexão com o ambiente publicado estão consistentes e sem credenciais privadas embutidas.
2. **Given** o pacote instalável Android instalado em um celular da família, **When** o usuário faz login com a mesma conta da plataforma Web, cria um registro no celular e alterna para modo avião, **Then** o registro aparece na Web, o selo de sincronização reflete o estado real (*Sincronizado* / *Offline*) e os dados continuam legíveis sem internet.

---

### User Story 4 - Manual Operacional da Família, Backup Portátil e Continuidade (Priority: P2)

Como administrador do núcleo familiar, quero uma documentação operacional concisa em português explicando o uso seguro no dia a dia — como convidar familiares definindo o papel adequado, como realizar cópias de segurança periódicas via exportação portátil, como revogar acessos e como migrar ou recuperar o acesso ao trocar de celular.

**Why this priority**: Garante autonomia de longo prazo para a família manter o histórico de saúde organizado, seguro e recuperável ao longo dos anos.

**Independent Test**: Pode ser testada revisando o guia operacional com um checklist de cenários reais (convidar cônjuge como `editor`, convidar familiar como `viewer`, exportar backup trimestral, revogar convite expirado e restaurar acesso em novo aparelho).

**Acceptance Scenarios**:

1. **Given** um administrador que precisa compartilhar o histórico de um filho com o cônjuge ou outro familiar, **When** consulta o guia operacional, **Then** encontra passos claros para gerar convite temporário, escolher o papel adequado (`admin`, `editor` ou `viewer`) e revogar acessos quando necessário.
2. **Given** um administrador preocupado com preservação de longo prazo dos dados, **When** segue a rotina de backup portátil do guia, **Then** consegue exportar os dados estruturados de cada perfil e verificar o estado da cota gratuita sem depender de suporte técnico.

---

### Edge Cases

- **Tentativa de publicação com credencial privada em variável pública:** O verificador de prontidão detecta imediatamente se alguma chave privada ou credencial administrativa foi colocada em variável exposta ao navegador ou ao aplicativo móvel e bloqueia com aviso claro.
- **Publicação parcial (Web publicada, mas aplicativo móvel ainda apontando para ambiente local):** A verificação de pré-empacotamento alerta quando o endereço configurado para o aplicativo móvel aponta para endereço local em vez do endereço público HTTPS.
- **Execução da suíte integrada sem credenciais externas configuradas:** Os testes integrados automatizados rodam integralmente de forma local e determinística (usando dados fictícios não sensíveis), sem exigir acesso pago ou internet ativa para validar a lógica e as regras de negócio.
- **Cota gratuita próxima do limite:** O guia operacional documenta claramente como configurar alertas de orçamento preventivos e como revisar anexos grandes (limite de 10 MB por arquivo) antes de incorrer em custos inesperados.
- **Troca de celular ou reinstalação do aplicativo:** Ao reinstalar e autenticar na mesma conta, o usuário recupera automaticamente todos os núcleos familiares, perfis e anexos sem perda de dados.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O projeto MUST fornecer um comando único de verificação integrada de qualidade que valide, em sequência, tipagem estrita, testes unitários e integrados de domínio, rotas protegidas do servidor, lógica móvel e build completo da plataforma Web e do pacote móvel.
- **FR-002**: A suíte de testes integrados MUST cobrir explicitamente: isolamento entre núcleos familiares distintos, restrição de escrita para o papel `viewer`, proteção contra remoção do último `admin`, ciclo completo de convite familiar (criação, aceite, expiração e revogação), exportação portátil de perfil e exclusão definitiva em cascata com trilha de auditoria.
- **FR-003**: O projeto MUST incluir um verificador automatizado de prontidão de produção que valide a presença e integridade das variáveis de ambiente da Web e do aplicativo Android, garantindo que nenhuma chave privada seja exposta ao cliente e que o aplicativo móvel aponte para endereço HTTPS válido em produção.
- **FR-004**: O projeto MUST incluir um fluxo automatizado de integração contínua (CI) que execute automaticamente os portões de qualidade (tipagem, testes e build) a cada envio de código ao repositório principal.
- **FR-005**: O projeto MUST disponibilizar um guia completo e passo a passo de publicação gratuita em português (`pt-BR`) cobrindo: criação do projeto na nuvem, ativação da autenticação, publicação das regras de segurança e índices, configuração de alerta de orçamento para armazenamento de arquivos, obtenção da chave do serviço de extração assistida, publicação da plataforma Web e verificação pós-publicação.
- **FR-006**: O projeto MUST disponibilizar assets visuais mínimos consistentes (ícone do aplicativo, ícone adaptativo Android e tela de abertura) e guia passo a passo de empacotamento e instalação do aplicativo Android (`.apk`) conectado ao ambiente real publicado.
- **FR-007**: O projeto MUST incluir um checklist estruturado de validação ponta a ponta em produção (Smoke Test Web + Android) cobrindo login real, sincronização bidirecional Web ↔ Android, leitura offline em modo avião, extração assistida de exame/carteirinha, compartilhamento de Dossiê PDF e exportação de consulta (`.ics` e Google Calendar).
- **FR-008**: O projeto MUST incluir um manual operacional familiar conciso cobrindo gestão de papéis (`admin`, `editor`, `viewer`), rotina recomendada de backup portátil (exportação estruturada), revogação de acessos, monitoramento da cota gratuita e aviso explícito de natureza estritamente organizacional (sem diagnóstico clínico).

### Key Entities *(include if feature involves data)*

- Esta fase não introduz novas entidades clínicas; opera integralmente sobre as **14 entidades de domínio** consolidadas nas Fases 1 e 2, adicionando artefatos de verificação de qualidade, configuração de empacotamento Android e documentação operacional.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% dos portões de qualidade (verificação de tipos, testes unitários e integrados, e builds Web + Android) executam com um único comando e concluem com 0 erros em menos de 3 minutos.
- **SC-002**: 100% dos cenários críticos de segurança e privacidade (isolamento multi-família, bloqueio de escrita para `viewer`, proteção do último `admin`, aceite/revogação de convites e exclusão em cascata) são validados automaticamente sem dependência de credenciais externas.
- **SC-003**: O verificador de prontidão identifica 100% das variáveis obrigatórias ausentes ou credenciais privadas expostas incorretamente antes da publicação.
- **SC-004**: Um administrador familiar consegue seguir o guia de publicação gratuita e colocar a plataforma Web no ar, com autenticação e armazenamento contínuo ativos, em menos de 30 minutos e com custo mensal inicial de R\$ 0,00.
- **SC-005**: Um administrador familiar consegue gerar o pacote Android instalável (`.apk`), instalar no celular e validar a sincronização bidirecional Web ↔ Android em menos de 20 minutos seguindo o roteiro de validação.

## Assumptions

- **Nenhuma alteração de escopo funcional clínico:** Todas as funcionalidades clínicas da Web (Fase 1) e do Android (Fase 2) já estão convergidas; a Fase 3 concentra-se em testes integrados, CI, prontidão de ambiente, empacotamento Android com identidade visual limpa e guias operacionais de publicação gratuita.
- **Contas gratuitas sob responsabilidade do administrador:** O administrador familiar criará suas próprias contas gratuitas nos serviços de nuvem, hospedagem e empacotamento seguindo o guia passo a passo, mantendo total posse sobre os dados da família.
- **Exclusões preservadas:** Mantêm-se fora de escopo publicação paga na Google Play Store (distribuição familiar inicial via `.apk` instalável gratuito), versão iOS/App Store, notificações push/alarmes, integração SUS/RNDS e interface de gestão do papel `caregiver`.
- **Idioma:** Toda a documentação operacional, checklists e mensagens do verificador de prontidão serão escritos em Português do Brasil (`pt-BR`).
