# Quickstart & Validation Guide — Feature 005

**Feature**: `005-correcoes-ux-pesquisa-personas`  
**Date**: 2026-12-27

## Prerequisites

- Node.js 20+ e npm workspaces instalados na raiz de `Saude_Familiar`.
- Dependências instaladas (`npm install` na raiz).

## Automated Verification Commands

Execute na raiz do repositório (`c:\Users\odair\Documents\Projetos\Saude_Familiar`):

```powershell
# 1. Typecheck em todos os pacotes (core, web, mobile)
npm run typecheck

# 2. Testes unitários e de rotas (core, web, mobile)
npm test

# 3. Build de produção Web
npm run build
```

**Expected outcome**: Zero erros de TypeScript, todos os testes passando (incluindo os novos testes para `mapFirebaseAuthError`, `formatAuditLogEntry`, `computeNiceYDomain`, `generateRecurringAppointmentDates`, `moveProfileToFamily`, `recordMedicationDose` e `/api/account/delete`) e build limpo do Next.js.

## End-to-End Validation Scenarios (Manual / Browser)

Inicie o servidor local com `npm run dev` e valide em Desktop (`1440x900`) e Mobile (`390x844`):

1. **Autenticação & Identidade (`/login`)**:
   - Acessar `/login` em aba limpa: confirmar que NÃO abre pré-autenticado no Modo Demo, exibe links `Termos de Uso` (`/termos`), `Política de Privacidade` (`/privacidade-politica`), `Esqueci minha senha` e botão mostrar/ocultar senha.
   - Criar conta com nome `"Marina Costa"`, e-mail e senha: confirmar redirecionamento imediato para `/` e cabeçalho exibindo `"Família de Marina"` (nunca o prefixo do e-mail).
   - Tentar cadastrar novamente o mesmo e-mail: confirmar mensagem amigável em português (zero `"Firebase: Error"`), e confirmar que o alerta desaparece ao alternar para Login.
2. **Onboarding Inclusivo (`/perfil`)**:
   - Ao criar primeiro perfil, confirmar seleção inicial (`Meu perfil (Adulto)`, `Familiar Adulto / Idoso`, `Criança / Adolescente`) sem campos perinatais abertos por padrão.
   - Ao escolher `Criança / Adolescente`, confirmar que `Dados Gestacionais e Perinatais` inicia recolhido e expansível sob demanda.
   - Salvar perfil e confirmar CTAs `Ir para Consulta Rápida` e `Adicionar outro perfil` junto à confirmação.
3. **Guarda Compartilhada & Auditoria (`/familia` e `/privacidade`)**:
   - Em `/familia`, confirmar papel padrão `Leitor` no convite, aviso explícito de acesso ao núcleo inteiro, proteção do único admin no dropdown de papel, e ação `Mover perfil para outro núcleo`.
   - Em `/privacidade`, confirmar Trilha de Auditoria exibindo nome do autor, data+hora (`DD/MM/AAAA às HH:mm`) e descrição em português (sem códigos crus), além da seção `Exclusão Completa da Conta`.
4. **Rotina Clínica & Dossiê (`/medicacoes`, `/consultas`, `/dossie`)**:
   - Confirmar badge `Para: <Nome>` nos formulários de Medicações, Exames e Cirurgias, e banner de alergias em `/medicacoes`.
   - Em `/medicacoes`, clicar em `Registrar dose tomada` e confirmar exibição de horário + responsável.
   - Em `/consultas`, criar consulta semanal com 4 sessões e confirmar criação das 4 datas.
   - Em `/dossie`, confirmar skeleton de carregamento (sem flash de `0 medicações`), checkboxes de seções (incluindo Cirurgias, Vacinas, Consultas e Especialistas) e exportação PDF refletindo a seleção.
5. **Gráficos, Acessibilidade e Polimento (`/exames`, `/`, mobile `390x844`)**:
   - Em `/exames` (`1440x900`), confirmar filtros dos gráficos em linha horizontal, eixo Y arredondado e linha renderizada imediatamente; confirmar ausência de badge literal `(Opcional)` e input de arquivo estilizado no Modo Escuro.
   - Em desktop (`1440x900`), navegar entre páginas e confirmar apenas 1 item ativo na sidebar.
   - Em mobile (`390x844`), confirmar zero scroll horizontal no cabeçalho com 2+ perfis, FAB `+` sem cobrir cards, rótulos legíveis nos botões e badge `0` em exames alterados em cor neutra/verde.
