# Research & Technical Decisions — Correções de Bugs e Melhorias de UX (Rodada 6 Personas)

**Feature**: `005-correcoes-ux-pesquisa-personas`  
**Date**: 2026-12-27  
**Input**: Relatório consolidado + 6 relatórios individuais (`2026-12-27_17-09`) e inspeção direta do código em `packages/core`, `apps/web` e `firebase/`.

---

## R-01: Bug de redirecionamento pós-login/cadastro e prefixo do e-mail no nome do núcleo

- **Root Cause Identificada**:
  1. Em `apps/web/src/lib/app-context.tsx`, `signUpWithEmail` chama `createUserWithEmailAndPassword` e só depois chama `updateProfile(cred.user, { displayName: name })`. O listener `onAuthStateChanged` dispara imediatamente após `createUserWithEmailAndPassword` com `fbUser.displayName === null`, fazendo fallback para `fbUser.email.split("@")[0]` e criando o núcleo `Família de <emailPrefix>` no Firestore antes de `updateProfile` completar.
  2. Em `apps/web/src/app/login/page.tsx`, `handleEmailSubmit` chama `router.push("/")` imediatamente após `signUpWithEmail`/`signInWithEmail` resolverem, mas antes de `onAuthStateChanged` concluir `setUser(session)`. Ao chegar em `/`, `ProtectedAppLayout` (`apps/web/src/app/(app)/layout.tsx`) vê `!loading && !user` e executa `router.replace("/login")`, remontando `LoginPage` com campos vazios.
  3. Erros do Firebase Auth são exibidos crus (`err.message`, ex.: `Firebase: Error (auth/email-already-in-use).`) e o state `error` não é limpo ao alternar entre Login e Cadastro.
- **Decision**:
  - Usar uma `pendingSignUpNameRef` em `AppProvider` (ou aguardar `updateProfile` + setar `session` explicitamente dentro de `signUpWithEmail`/`signInWithEmail` antes de resolver a Promise) e evitar que `onAuthStateChanged` crie a família com `displayName` nulo durante um cadastro em andamento.
  - Só chamar `router.replace("/")` em `LoginPage` após `signUpWithEmail`/`signInWithEmail` terem populado o estado `user` no contexto (eliminando a corrida com `ProtectedAppLayout`).
  - Criar função pura `mapFirebaseAuthError(error: unknown): string` em `@saude-familiar/core` (ou `apps/web/src/lib/auth-errors.ts`) traduzindo códigos (`auth/email-already-in-use`, `auth/invalid-credential`, `auth/weak-password`, `auth/too-many-requests`, `auth/user-not-found`, `auth/wrong-password`) para mensagens claras em português.
  - Limpar `setError(null)` e `setInfo(null)` ao alternar entre Login e Cadastro.
- **Rationale**: Elimina a race condition de forma determinística tanto em desktop quanto em mobile, garante nome real no núcleo e melhora a confiança na primeira tela.
- **Alternatives considered**:
  - *Aguardar `setTimeout` após `signUpWithEmail`*: Rejeitado por ser frágil e depender de latência de rede.
  - *Chamar `router.push("/")` apenas no `useEffect` de `LoginPage`*: Insuficiente sozinho porque `onAuthStateChanged` ainda dispararia antes de `updateProfile` e criaria o núcleo com o prefixo do e-mail.

---

## R-02: Isolamento de perfis para guarda compartilhada vs. modelo multi-tenant `families/{familyId}`

- **Contexto Constitucional**: O Princípio I da Constituição exige que todos os dados clínicos e documentos permaneçam isolados sob `families/{familyId}` com controle de acesso via Security Rules por papel (`admin`, `editor`, `viewer`).
- **Decision**:
  - Manter `families/{familyId}` como fronteira de segurança (zero violação ao Princípio I).
  - Implementar **migração de perfil entre núcleos (`moveProfileToFamily`)** no `HealthDataRepository` (Demo + Firebase), permitindo ao administrador mover um perfil existente (e todas as suas subcoleções clínicas + metadados de documentos) para outro núcleo onde também seja `admin`, ou criar um núcleo dedicado para o filho em 1 fluxo guiado.
  - Alterar o papel padrão do convite em `/familia` de `editor` para `viewer` (`Leitor`), exibir alerta explícito de que o convite concede acesso a **todos os perfis do núcleo selecionado**, e bloquear auto-rebaixamento quando o usuário for o único `admin` do núcleo.
- **Rationale**: Resolve diretamente a dor de Thiago e Fernanda (isolar a ficha pessoal do titular da ficha compartilhada da criança) sem reescrever as Firebase Security Rules ou quebrar o modelo multi-tenant exigido pela Constituição.
- **Alternatives considered**:
  - *ACL por perfil individual dentro do mesmo núcleo (`allowedProfileIds` por membro)*: Exigiria alterar todas as regras de leitura/escrita de 10 subcoleções no Firestore e no Storage (`storage.rules`), aumentando significativamente a complexidade e o risco de regressão de segurança (violando YAGNI — Princípio VI).

---

## R-03: Trilha de Auditoria legível em português com autor, horário e resumo

- **Root Cause Identificada**: `auditLogSchema` em `packages/core/src/schemas/index.ts` possui apenas `{ id, userId, action, entity, entityId, metadata, createdAt }`. A tela `/privacidade` formata `createdAt` com `formatDatePtBr` (sem `HH:mm`) e imprime `action` e `entity` crus em inglês.
- **Decision**:
  - Estender `auditLogSchema` com campos opcionais retrocompatíveis: `actorName?: string`, `actorEmail?: string`, `summary?: string`.
  - Criar helper `formatAuditLogEntry(log, familyMembers)` e `formatDateTimePtBr(iso)` em `@saude-familiar/core` que:
    1. Resolve o autor via `log.actorName` → fallback `family.members[log.userId]?.displayName` → fallback `"Responsável"`.
    2. Formata data e hora exatas (`DD/MM/AAAA às HH:mm`).
    3. Traduz `action` (`create` → `cadastrou`, `update` → `atualizou`, `delete` → `excluiu`, `export` → `exportou`) e `entity` (`profile` → `perfil`, `medication` → `medicação`, `exam` → `exame`, `appointment` → `consulta`, `vaccine` → `vacina`, `surgeryHospitalization` → `cirurgia/internação`, `familyHistory` → `histórico familiar`, `family` → `núcleo familiar`) usando `log.summary` quando disponível.
  - Atualizar `DemoHealthRepository` e `FirebaseHealthRepository` para gravar `actorName`, `actorEmail` e `summary` (quando o contexto do ator ou nome do registro estiver disponível).
- **Rationale**: Retrocompatível com logs antigos já gravados no Firestore (sem quebra de schema) e entrega rastreabilidade real para cenários de guarda compartilhada e linguagem simples para iniciantes.
- **Alternatives considered**:
  - *Diff JSON completo campo-a-campo armazenado em cada log*: Rejeitado por inflar documentos no Firestore (plano gratuito) e poder duplicar dados clínicos sensíveis dentro de `auditLogs` (que são imutáveis). Um `summary` descritivo conciso (ex.: `"Atualizou medicação Clenil HFA"`) resolve o requisito com segurança e baixo custo.

---

## R-04: Exclusão completa da conta do usuário (LGPD) e páginas legais públicas

- **Decision**:
  - Criar rotas públicas estáticas em `apps/web/src/app/termos/page.tsx` e `apps/web/src/app/privacidade-politica/page.tsx` acessíveis sem login (linkadas em `/login` e `/privacidade`).
  - Adicionar `Esqueci minha senha` em `/login` usando `sendPasswordResetEmail(firebaseClient.auth, email)` nativo do Firebase Auth (custo zero).
  - Criar endpoint `POST /api/account/delete` (validando `Authorization: Bearer <idToken>` via Firebase Admin SDK) que:
    1. Remove o usuário dos núcleos onde é membro (ou exclui núcleos onde é o único membro, removendo subcoleções e arquivos do Storage em cascata).
    2. Exclui o documento `users/{uid}` e a conta no Firebase Auth (`adminAuth.deleteUser(uid)`).
    3. No Modo Demonstração, limpa a sessão demo e exibe feedback claro.
- **Rationale**: Cumpre a exigência de transparência e exclusão definitiva de conta apontada por Fernanda, Marina e Thiago, mantendo o backend 100% na stack gratuita (Vercel + Firebase Admin já configurados).
- **Alternatives considered**:
  - *`deleteUser()` apenas no client SDK*: Falha frequentemente com `auth/requires-recent-login` e deixaria dados órfãos no Firestore/Storage se o cliente desconectar no meio. O endpoint autenticado garante limpeza consistente.

---

## R-05: Gráficos de Evolução (`/exames`) e cascata CSS de `.input-field`

- **Root Cause Identificada**:
  1. Em `apps/web/src/app/globals.css`, `.input-field` (com `@apply w-full ...`) foi declarada fora de `@layer components`, vencendo `w-auto` na cascata do Tailwind e forçando os 3 `<select>` de `BiomarkerChart` a ocuparem 100% da largura (empilhados em coluna).
  2. `yDomain` em `BiomarkerChart` usa `Number((maxVal + pad).toFixed(2))`, gerando extremos decimais feios (`4.54`, `6.11`).
  3. `<Line>` do Recharts usa `isAnimationActive={true}` por padrão, o que pode deixar o traço invisível em capturas rápidas ou transições de aba.
  4. Em `ExamExtractionReviewModal`, `examTypeCode` inicia como `"PAINEL_MULTIPLO"` cujo label no catálogo é `"Painel / Múltiplos Exames (Opcional)"`, sendo salvo e renderizado como badge verde literal no card do exame.
- **Decision**:
  - Envolver `.card-surface`, `.input-field`, `.btn-primary` e `.btn-secondary` em `@layer components { ... }` em `globals.css`.
  - Criar função pura `computeNiceYDomain(values: number[]): [number, number]` em `@saude-familiar/core` (arredondando para múltiplos limpos de 0.5, 1, 2, 5, 10, 20, 50, 100 conforme amplitude).
  - Configurar `<Line isAnimationActive={false} connectNulls />` em `BiomarkerChart` e layout horizontal responsivo (`flex flex-col gap-2 sm:flex-row sm:flex-wrap`) nos filtros.
  - Em `exames/page.tsx` e `exam-extraction-review-modal.tsx`, usar `"Painel / Múltiplos Exames"` sem o sufixo `"(Opcional)"` no valor salvo e só renderizar o badge de tipo de exame quando o usuário tiver selecionado um tipo específico (ou quando `examTypeCode !== "PAINEL_MULTIPLO"`).
  - Estilizar o `<input type="file">` com utilitários Tailwind `file:mr-3 file:rounded-lg file:border-0 file:bg-teal-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-teal-700 dark:file:bg-slate-800 dark:file:text-teal-300` para harmonizar no Modo Escuro.
- **Rationale**: Corrige de uma só vez layout desktop, legibilidade do eixo Y, renderização da linha, dark mode do input de arquivo e o badge literal.
- **Alternatives considered**:
  - *Substituir Recharts por outra biblioteca*: Desnecessário; a Constituição já padroniza Recharts e os ajustes são pontuais.

---

## R-06: Dossiê Clínico completo/configurável, Check-in de Dose e Recorrência de Consultas

- **Decision**:
  - **Dossiê (`/dossie`)**: Adicionar estado `loading` explícito (skeleton/carregamento antes de exibir qualquer contador), adicionar checkboxes de seções (`perinatal`, `medications`, `exams`, `vaccines`, `surgeries`, `appointments`, `professionals`, `familyHistory` — todos marcados por padrão), carregar `listProfessionals(activeFamily.id)` e renderizar todas as seções selecionadas tanto na prévia em tela quanto no `generateDossierPdf`.
  - **Check-in de última dose (`/medicacoes`)**: Estender `medicationSchema` com campos opcionais `lastDoseTakenAt?: string`, `lastDoseRecordedBy?: string` e `lastDoseNotes?: string`. Adicionar botão de 1 clique `"Registrar dose tomada"` em cada card de medicação ativa (preenchendo timestamp atual + `user.displayName`).
  - **Recorrência em Consultas (`/consultas`)**: Estender `appointmentSchema` com campo opcional `recurrenceGroupId?: string` e `recurrencePattern?: "none" | "weekly" | "biweekly" | "monthly"`. No formulário de nova consulta, permitir escolher recorrência + número de sessões (2 a 24), gerando as ocorrências futuras em lote via `repository.saveAppointment` (ou helper `generateRecurringAppointmentDates` em `@saude-familiar/core`).
- **Rationale**: Atende diretamente Roberto, Fernanda e Thiago sem violar o Princípio VI (não cria push notifications nem alarmes complexos; mantém escopo organizacional simples).
- **Alternatives considered**:
  - *Tabela separada `medicationDoseLogs` no Firestore*: Rejeitado por YAGNI; guardar `lastDoseTakenAt` e `lastDoseRecordedBy` no documento da medicação (e registrar na trilha de auditoria) atende o caso de troca de guarda sem novas coleções nem índices extras.

---

## R-07: Acessibilidade para Baixo Letramento Digital, Sidebar e Layout Mobile

- **Decision**:
  - **Sidebar Desktop (`app-shell.tsx`)**: Garantir comparação estrita de rota ativa (`pathname === item.href` normalizando trailing slash) e remover qualquer estilo `focus:` residual que imite o fundo ativo, assegurando que apenas 1 item fique destacado.
  - **Cabeçalho Mobile (`profile-switcher.tsx`)**: Remover `overflow-x-auto` do container que engloba o título da família; aplicar `truncate max-w-[200px] sm:max-w-xs` no nome da família e scroll horizontal limpo (sem barra visível) apenas na faixa de pílulas de perfil quando houver 3+ perfis; evitar renderização dupla de pílulas ativas durante `loading`.
  - **Microcopy & Rótulos de Ícones**:
    - Unificar `"Medicações"` na barra mobile e nas páginas (ou subtítulo claro `"Medicações (Remédios)"`).
    - Acompanhar termos técnicos com português simples: `"Exames Alterados (Biomarcadores)"`, `"Resumo para Consulta (Dossiê)"`, `"Salvar na agenda (.ics)"`, `"Backup dos dados (JSON)"`.
    - Adicionar rótulos curtos/legíveis nos botões de Editar/Excluir dos cards (`Editar`, `Excluir`), no botão de tema (`Claro`/`Escuro` em desktop ou tooltip/aria claro), e no botão `Sair`.
    - Ajustar contraste de textos auxiliares de `text-slate-400` para `text-slate-600 dark:text-slate-300` em textos informativos importantes.
    - Aumentar margem inferior do conteúdo no mobile e posicionar o FAB `+` em `bottom-24 right-4` com rótulo acessível `"Novo"` ou espaçamento limpo para não cobrir o card inferior.
    - Badge `0` em `Exames Alterados` usa `bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200` (só fica vermelho quando `> 0`), e empty states do Dashboard ganham links diretos (`+ Adicionar medicação`, `+ Adicionar exame`, `+ Agendar consulta`).
- **Rationale**: Eleva dramaticamente a usabilidade para público iniciante/idoso (Tereza) sem infantilizar a interface para usuários avançados (Marina, Roberto, Thiago, Fernanda).
