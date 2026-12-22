# Saúde Familiar Constitution

## Core Principles

### I. Privacidade, Segurança Multi-Tenant e LGPD (NON-NEGOTIABLE)
Todos os dados clínicos e documentos DEVEM ser isolados por núcleo familiar (`families/{familyId}`) e protegidos no servidor por Firebase Security Rules (Firestore e Storage) baseadas em papéis (`admin`, `editor`, `viewer`, com o papel `caregiver` previsto estruturalmente desde a base). Arquivos anexados (PDFs e imagens) DEVEM residir em caminhos estritamente privados, sem URL pública, respeitando o limite máximo de 10 MB e formatos seguros (PDF, JPG, PNG, WebP). O sistema DEVE oferecer portabilidade completa via exportação JSON, exclusão em cascata com confirmação forte, trilha de auditoria (`auditLogs`) e NUNCA DEVE incluir dados reais de saúde em seeds, testes ou modo demonstração.

### II. Escopo Estritamente Organizacional (Sem Diagnóstico Clínico)
O Saúde Familiar DEVE atuar exclusivamente como plataforma de organização, registro, consulta rápida, acompanhamento visual e exportação de histórico de saúde familiar. O sistema NUNCA DEVE emitir diagnósticos médicos, interpretações clínicas de resultados ou recomendações terapêuticas. Qualquer extração de biomarcadores de PDFs via IA DEVE exibir aviso explícito de privacidade antes do envio, exigir conferência e aprovação manual do usuário antes da gravação no banco e manter fluxo 100% manual equivalente.

### III. Núcleo Compartilhado e Paridade Web + Android (Core-First)
Toda regra de domínio, schema de validação (Zod), catálogo padronizado, normalizador de biomarcadores e contrato de repositório DEVE ser implementado em `packages/core` dentro de um monorepo TypeScript (`npm workspaces`). Os clientes Web (`apps/web`, Next.js) e Android (`apps/mobile`, Expo/React Native) DEVEM consumir `@saude-familiar/core`, evitando duplicação de lógica de negócio. A camada de persistência DEVE operar com disponibilidade contínua e suporte offline-first (Firebase Auth + Cloud Firestore + Storage), eliminando backends gratuitos que hibernam por inatividade.

### IV. Padronização de Dados e Integridade Relacional
Campos estruturados de perfil (`bloodType`, `relationship`, `sex`), especialidades de médicos e terapeutas (`medical` e `therapy`), tipos de exame, graus de parentesco e catálogo de biomarcadores DEVEM utilizar listas pré-preenchidas definidas em `packages/core`, permitindo extensão controlada pelo usuário. Toda tela que referencie profissional de saúde (Medicamentos, Exames e Laudos, Consultas, Cirurgias e Internações) DEVE utilizar seletor unificado conectado à base `professionals` da família com cadastro rápido inline. Exames e resultados de biomarcadores DEVEM vincular-se a tipos de exame e laboratórios/clínicas padronizados (`labs`) para garantir cruzamento histórico confiável e comparação correta de faixas de referência.

### V. Ergonomia de Consulta Rápida e Interface Acessível
A interface DEVE ser projetada para uso real em consultórios e emergências: tema claro limpo como padrão (com alternância para modo escuro), seletor global de perfil no topo com troca em um toque e Dashboard em "Modo Consulta Rápida" exibindo card fixo de resumo clínico (alergias em destaque, tipo sanguíneo, condições crônicas), medicações ativas e alertas passivos de vacinas pendentes sem notificações invasivas. No mobile, a navegação DEVE priorizar barra inferior enxuta (5 itens) e botão de ação rápida `+`; na Web Desktop, DEVE otimizar tarefas de maior volume (upload em lote de PDFs, gráficos comparativos, exportação de Dossiê PDF e gestão de membros/convites).

### VI. Stack Gratuita Sustentável, Qualidade e Simplicidade (YAGNI)
A solução inicial DEVE operar integralmente em camadas gratuitas sustentáveis (Firebase Auth/Firestore no plano Spark, Firebase Storage no plano Blaze dentro da cota gratuita de 5 GB com alerta de orçamento, Vercel Hobby para Next.js/API Routes e Gemini API free tier), mantendo interfaces desacopladas para eventual migração a tiers pagos sem reescrita. Funcionalidades fora do escopo definido (integração SUS/RNDS, push notifications/alarmes complexos de medicamentos, telemedicina e interface de gestão do papel `caregiver`) NÃO DEVEM ser introduzidas prematuramente.

## Restrições Técnicas e Arquiteturais

- **Monorepo:** TypeScript estrito com `npm workspaces` organizando `packages/core`, `apps/web`, `apps/mobile` e `firebase/`.
- **Backend & Storage:** Firebase Auth (Google Sign-In + E-mail/Senha), Cloud Firestore (estrutura multi-tenant sob `families/{familyId}`) e Firebase Storage privado. Convites familiares DEVEM operar via código/link compartilhável validado no servidor, sem dependência de servidor SMTP pago.
- **Segurança de Segredos e APIs:** Chaves privadas (Gemini API Key, credenciais Firebase Admin) NUNCA DEVEM ser expostas ao bundle do cliente Web ou Mobile. Rotas de API do Next.js (`/api/exams/extract`, `/api/families/invite/accept`) DEVEM validar obrigatoriamente o Firebase ID Token enviado via cabeçalho `Authorization: Bearer`.
- **Módulos Obrigatórios da V2:** Dashboard (Modo Consulta Rápida), Ficha do Perfil (com Dados Perinatais para perfis `child`), Exames e Laudos unificados + Gráficos de Biomarcadores (Recharts) + Extração IA, Medicações (Em Uso/Histórico + reações adversas + médico prescritor), Carteira de Vacinação, Diretório Unificado de Especialistas (Médicos e Terapeutas), Consultas, Cirurgias e Internações (tela dedicada), Histórico Familiar (tela dedicada), Dossiê PDF, Gestão de Núcleo Familiar e Privacidade/LGPD.
- **Modo Demonstração:** A aplicação DEVE oferecer acesso imediato em Modo Demonstração com dados fictícios e não sensíveis (sem exigir credenciais externas configuradas) para validação e testes locais.

## Fluxo de Desenvolvimento e Portões de Qualidade

- **Spec-Driven Development (SDD):** Toda nova funcionalidade ou mudança estrutural DEVE seguir o ciclo do Spec Kit (`specify` → `clarify` → `plan` → `checklist` → `tasks` → `analyze` → `implement` → `converge`), mantendo especificações, planos e tarefas sincronizados com o código.
- **Entrega Faseada:** A construção DEVE progredir em entregas verticais verificáveis: Fase 1 (Monorepo + `packages/core` + regras Firebase + `apps/web` completa com IA e Dossiê PDF), Fase 2 (`apps/mobile` Expo Android consumindo `@saude-familiar/core` e as mesmas APIs) e Fase 3 (testes integrados, documentação operacional e preparo de deploy gratuito).
- **Portões de Qualidade (Quality Gates):** Nenhuma tarefa pode ser marcada como concluída sem: (1) verificação de tipos TypeScript sem erros nos pacotes afetados, (2) execução bem-sucedida dos testes automatizados de `packages/core` e rotas críticas, (3) build de produção limpo do alvo afetado (`apps/web` / `apps/mobile`) e (4) conferência explícita contra os princípios de privacidade e escopo desta Constituição.

## Governance

Esta Constituição prevalece sobre quaisquer práticas ad-hoc, templates secundários ou decisões locais de implementação. Todas as especificações (`/speckit-specify`), planos técnicos (`/speckit-plan`), revisões de código e verificações (`/speckit-analyze`) DEVEM validar conformidade explícita com os princípios aqui definidos; qualquer desvio ou complexidade adicional DEVE ser justificado por escrito antes da implementação.

- **Procedimento de Emenda:** Alterações nesta Constituição exigem proposta explícita via `/speckit-constitution`, registro do impacto no Sync Impact Report, atualização da data `Last Amended` e revisão dos artefatos de especificação/plano afetados caso haja quebra de compatibilidade.
- **Política de Versionamento (SemVer):**
  - `MAJOR`: remoção ou redefinição incompatível de princípios ou garantias de privacidade/arquitetura.
  - `MINOR`: adição de novo princípio, seção normativa ou expansão material de regras.
  - `PATCH`: esclarecimentos de redação, correções ortográficas e ajustes sem impacto normativo.

**Version**: 1.0.0 | **Ratified**: 2026-12-22 | **Last Amended**: 2026-12-22
