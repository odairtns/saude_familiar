# Implementation Plan: Correções de Bugs e Melhorias de UX da Rodada de Pesquisa com 6 Personas

**Branch**: `005-correcoes-ux-pesquisa-personas` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)  
**Input**: Feature specification from `specs/005-correcoes-ux-pesquisa-personas/spec.md` (baseada na rodada `2026-12-27_17-09` com 6 personas).

## Summary

Corrigir os bugs críticos e barreiras de adoção identificados na primeira rodada de pesquisa de usabilidade Web (Desktop `1440x900` e Mobile `390x844`), atacando 5 frentes integradas em `packages/core` e `apps/web`:
1. **Autenticação, Redirecionamento e Identidade (`/login`, `AppProvider`)**: eliminar a race condition que impedia o redirecionamento pós-cadastro/login e fazia o núcleo usar o prefixo do e-mail; traduzir erros do Firebase Auth para português; adicionar mostrar/ocultar senha, `Esqueci minha senha`, páginas legais `/termos` e `/privacidade-politica` e reequilibrar hierarquia visual do Modo Demonstração.
2. **Onboarding Inclusivo (`/perfil`)**: substituir o default pediátrico/gestacional por escolha explícita de contexto inicial (`Meu perfil (Adulto)`, `Familiar Adulto / Idoso`, `Criança / Adolescente`), manter `Dados Gestacionais e Perinatais` recolhido por padrão em novos perfis infantis, adaptar subtítulos e adicionar CTAs pós-salvamento.
3. **Governança para Guarda Compartilhada e LGPD (`/familia`, `/privacidade`, `/api/account/delete`)**: alterar papel padrão de convite para `Leitor`, exibir aviso explícito de escopo por núcleo, proteger único `admin`, implementar `moveProfileToFamily` para isolar perfis entre núcleos, enriquecer `AuditLog` com autor/horário/resumo em português e oferecer exclusão completa da conta.
4. **Rotina Clínica e Dossiê PDF (`/dossie`, `/medicacoes`, `/consultas`, `/exames`, `/cirurgias-internacoes`)**: adicionar estado de carregamento e checkboxes de seções no Dossiê (incluindo Cirurgias, Vacinas, Consultas e Especialistas na prévia + PDF), exibir nome do paciente ativo nos formulários e banner de alergias em Medicações, adicionar check-in de última dose em Medicações e recorrência em Consultas.
5. **Acessibilidade, Gráficos e Polimento Visual (`globals.css`, `BiomarkerChart`, `AppShell`, `ProfileSwitcher`, Dashboard)**: mover utilitários customizados para `@layer components` (desempilhando filtros dos gráficos), arredondar eixo Y e desativar animação inicial da linha SVG, remover tag literal `(Opcional)` em exames, corrigir destaque duplo da sidebar, badge `0` em exames alterados, input de arquivo no Modo Escuro, overflow horizontal no cabeçalho mobile, espaçamento do FAB `+` e microcopy com rótulos claros para baixa proficiência digital.

## Technical Context

**Language/Version**: TypeScript 5.x (strict) sobre Node.js 20+ (`npm workspaces`)  
**Primary Dependencies**: Next.js 15 (App Router), React 19, Tailwind CSS 3, Recharts, jsPDF, Lucide React, Zod, Firebase JS SDK (Auth, Firestore, Storage), Firebase Admin SDK  
**Storage**: Cloud Firestore (`families/{familyId}/...`), Firebase Storage privado (`families/{familyId}/...`), e `DemoHealthRepository` em memória para Modo Demonstração  
**Testing**: Vitest / Node test runner via `npm run test:core`, `npm run test:web`, `npm run test:mobile` e `npm run typecheck`  
**Target Platform**: Web Responsiva (Desktop `1440x900` e Mobile `390x844`, Vercel Hobby) com contratos compartilhados em `@saude-familiar/core` (mantendo paridade e compilação de `apps/mobile`)  
**Project Type**: Monorepo TypeScript (`packages/core`, `apps/web`, `apps/mobile`, `firebase`)  
**Performance Goals**: Redirecionamento pós-autenticação determinístico em < 1s após resposta do Firebase Auth; renderização imediata da linha SVG nos gráficos sem atraso de animação; zero flash de contadores zerados no Dossiê  
**Constraints**: Operar 100% na stack gratuita (Firebase Spark/Blaze cota gratuita, Vercel Hobby); retrocompatibilidade total com documentos já gravados no Firestore; zero exposição de chaves privadas no cliente; escopo estritamente organizacional (sem diagnóstico ou push notifications complexos)  
**Scale/Scope**: 12 módulos Web afetados, 1 nova API route (`/api/account/delete`), 2 novas páginas legais estáticas (`/termos`, `/privacidade-politica`), 5 novos helpers puros + extensões de schema/repositório em `packages/core`

## Constitution Check

*GATE: Evaluated before Phase 0 and re-checked after Phase 1 design.*

| Princípio | Status | Verificação |
| :--- | :---: | :--- |
| **I. Privacidade, Segurança Multi-Tenant e LGPD** | PASS | Isolamento sob `families/{familyId}` preservado integralmente. Migração entre núcleos (`moveProfileToFamily`) exige `admin` em origem e destino. `/api/account/delete` valida `Authorization: Bearer <idToken>`. Páginas legais `/termos` e `/privacidade-politica` publicadas. Trilha de auditoria sem dados sensíveis duplicados, com autor e horário. |
| **II. Escopo Estritamente Organizacional** | PASS | Check-in de última dose e recorrência de consultas são puramente organizacionais (sem diagnósticos, recomendações clínicas ou alertas médicos). Consentimento explícito de IA mantido intacto. |
| **III. Core-First e Paridade Web + Android** | PASS | Extensões de schema (`AuditLog`, `Medication`, `Appointment`), métodos do repositório (`moveProfileToFamily`, `recordMedicationDose`) e helpers puros (`mapFirebaseAuthError`, `formatAuditLogEntry`, `formatDateTimePtBr`, `computeNiceYDomain`, `generateRecurringAppointmentDates`) vivem em `packages/core`. `apps/mobile` mantém `typecheck` e testes verdes. |
| **IV. Padronização de Dados e Integridade Relacional** | PASS | Catálogos padronizados preservados; opção default de tipo de exame deixa de gravar o texto `"(Opcional)"` como badge no card. |
| **V. Ergonomia de Consulta Rápida e Interface Acessível** | PASS | Tema claro mantido como padrão; contraste melhorado; microcopy acessível com rótulos visíveis em ícones críticos; cabeçalho mobile sem overflow horizontal; contexto do paciente e alergias reforçados nos formulários. |
| **VI. Stack Gratuita Sustentável e YAGNI** | PASS | Zero serviços pagos adicionados (`sendPasswordResetEmail` nativo do Firebase Auth, páginas estáticas no Next.js, sem push notifications/alarmes). |

**Post-Design Re-Check**: PASS em todos os 6 princípios. Nenhuma violação ou exceção necessária.

## Project Structure

### Documentation (this feature)

```text
specs/005-correcoes-ux-pesquisa-personas/
├── spec.md                              # Especificação derivada da rodada de 6 personas
├── plan.md                              # Este arquivo (/speckit-plan)
├── research.md                          # Diagnóstico de causa raiz e decisões técnicas (Phase 0)
├── data-model.md                        # Extensões retrocompatíveis de schema (Phase 1)
├── quickstart.md                        # Cenários de validação automatizada e manual (Phase 1)
├── contracts/
│   └── api-and-repository.md            # Contrato de /api/account/delete, Repository e Core Helpers
└── tasks.md                             # Gerado posteriormente por /speckit-tasks
```

### Source Code (repository root)

```text
packages/core/
├── src/
│   ├── schemas/index.ts                 # Extensões: AuditLog, Medication (lastDose), Appointment (recurrence), DossierSectionSelection
│   ├── utils/index.ts                   # Helpers: mapFirebaseAuthError, formatDateTimePtBr, formatAuditLogEntry, computeNiceYDomain, generateRecurringAppointmentDates
│   ├── catalogs/index.ts                # Ajuste label PAINEL_MULTIPLO sem "(Opcional)" literal
│   └── repositories/
│       ├── types.ts                     # moveProfileToFamily, recordMedicationDose, AuditActorContext
│       ├── demo-repository.ts           # Implementação Demo + auditoria enriquecida
│       └── firebase-repository.ts       # Implementação Firestore + auditoria enriquecida
└── tests/                               # Testes unitários para novos helpers e métodos de repositório

apps/web/
├── src/
│   ├── app/
│   │   ├── globals.css                  # @layer components para .input-field/.card-surface/.btn-*
│   │   ├── login/page.tsx               # Fix redirect, erros PT-BR, olho senha, esqueci senha, termos/privacidade, hierarquia Demo
│   │   ├── termos/page.tsx              # Página pública Termos de Uso
│   │   ├── privacidade-politica/page.tsx# Página pública Política de Privacidade e LGPD
│   │   ├── api/account/delete/route.ts  # Endpoint autenticado para exclusão definitiva da conta
│   │   └── (app)/
│   │       ├── page.tsx                 # Dashboard: badge 0 neutro/verde, CTAs em empty states, microcopy acessível
│   │       ├── perfil/page.tsx          # Onboarding inclusivo, perinatal colapsado por padrão, subtítulo dinâmico, CTAs pós-save
│   │       ├── familia/page.tsx         # Default Leitor, aviso de escopo, mover perfil entre núcleos, trava admin único, input mobile
│   │       ├── privacidade/page.tsx     # Auditoria humana (autor + HH:mm + PT-BR) e Exclusão Completa da Conta
│   │       ├── dossie/page.tsx          # Skeleton loading, checkboxes de seções, prévia com Cirurgias/Vacinas/Consultas/Especialistas
│   │       ├── medicacoes/page.tsx      # Contexto do paciente, banner de alergias, check-in última dose, rótulos Editar/Excluir
│   │       ├── consultas/page.tsx       # Recorrência (semanal/quinzenal/mensal), rótulos claros (.ics)
│   │       ├── exames/page.tsx          # Sem tag "(Opcional)" literal, contexto do paciente
│   │       ├── cirurgias-internacoes/page.tsx # Contexto do paciente no formulário
│   │       └── especialistas/page.tsx   # Ajuste alinhamento busca mobile
│   ├── components/
│   │   ├── layout/
│   │   │   ├── app-shell.tsx            # Exclusividade item ativo sidebar, nomenclatura unificada, espaçamento FAB mobile
│   │   │   └── profile-switcher.tsx     # Truncate nome núcleo sem overflow mobile, sem piscada dupla, rótulos Tema/Sair
│   │   ├── exams/
│   │   │   ├── biomarker-chart.tsx      # Filtros horizontais desktop, computeNiceYDomain, Line isAnimationActive={false}
│   │   │   └── exam-extraction-review-modal.tsx # Contexto do paciente, estilização file input dark mode
│   │   └── pdf/
│   │       └── dossier-pdf-generator.ts # Suporte a DossierSectionSelection e seção Especialistas vinculados
│   └── lib/
│       └── app-context.tsx              # Fix race condition signUp/signIn + displayName antes de criar núcleo + deleteAccount helper
└── tests/                               # Testes de rota (/api/account/delete) e utilitários Web
```

**Structure Decision**: Utilizar a estrutura existente do monorepo (`packages/core` + `apps/web`), mantendo `packages/core` como fonte única de verdade para schemas, contratos de repositório e helpers puros, preservando compatibilidade com `apps/mobile` e `firebase/firestore.rules`.

## Complexity Tracking

Nenhuma violação à Constituição foi identificada. Todas as mudanças seguem o padrão arquitetural vigente no monorepo.
