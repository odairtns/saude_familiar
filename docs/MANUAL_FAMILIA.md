# Manual Operacional da Família — Saúde Familiar V2

> **Aviso importante:** O Saúde Familiar V2 tem finalidade **estritamente organizacional**. Ele não realiza diagnóstico médico, não interpreta exames clinicamente e não substitui orientação de médicos, pediatras, dentistas ou outros profissionais de saúde.

---

## 1. Papéis no Núcleo Familiar

Ao convidar alguém em **Mais → Núcleo Familiar** (Android) ou **Núcleo Familiar** (Web), escolha o papel adequado:

| Papel | O que pode fazer | Quando usar |
| :--- | :--- | :--- |
| **Administrador (`admin`)** | Acesso total: gerenciar perfis, registros, gerar/revogar convites, alterar papéis e excluir perfis. *(O sistema impede remover o último `admin`.)* | Titular e cônjuge/co-responsável principal. |
| **Editor (`editor`)** | Criar, editar e consultar perfis, exames, medicações, vacinas, consultas, cirurgias e histórico familiar. Não gerencia convites nem exclusão definitiva de perfis. | Familiares que ajudam a registrar exames e consultas. |
| **Somente Leitura (`viewer`)** | Visualizar o Modo Consulta Rápida, Dossiê PDF e históricos sem botões de alteração ou exclusão (exibe selo **Leitura** no cabeçalho). | Avós, tios ou familiares que precisam apenas consultar alergias, medicações e vacinas. |

---

## 2. Como Convidar e Revogar Acessos

1. **Convidar:** abra **Núcleo Familiar**, selecione o papel desejado e toque em **Gerar Código de Convite**. Compartilhe o código temporário pelo WhatsApp com o familiar.
2. **Aceitar:** o familiar cria a própria conta (gratuita) no app ou na Web, acessa **Núcleo Familiar** e informa o código recebido.
3. **Revogar:** caso um convite não tenha sido usado ou você deseje remover um acesso, clique em **Revogar** (no convite) ou **Remover membro** (na lista de membros). O bloqueio é imediato nas regras do servidor.

---

## 3. Rotina Recomendada de Backup Portátil (LGPD)

Mesmo com seus dados salvos na nuvem com alta disponibilidade, recomendamos uma rotina simples a cada **3 meses**:

1. Acesse **Privacidade / LGPD**.
2. Para cada perfil da família, toque em **Exportar Dados (JSON)**.
3. Salve o arquivo `.json` em uma pasta pessoal segura (ex.: Google Drive pessoal ou HD externo criptografado).

---

## 4. Troca de Celular ou Reinstalação

- Todos os dados clínicos, perfis e anexos ficam sincronizados na sua conta na nuvem.
- Ao trocar de celular Android, basta instalar novamente o `.apk` (ou acessar a Web) e fazer login com o mesmo e-mail/Google: todo o histórico é restaurado automaticamente.

---

## 5. Monitoramento da Cota Gratuita

- **Anexos:** cada PDF ou foto tem limite máximo de **10 MB**. Prefira PDFs digitais originais dos laboratórios (geralmente < 500 KB), pois ocupam muito pouco da cota gratuita de 5 GB do Firebase Storage.
- **Alertas de orçamento:** mantenha o alerta de orçamento configurado no Google Cloud Billing (conforme [DEPLOY_GRATUITO.md](./DEPLOY_GRATUITO.md)) para receber um e-mail caso o uso chegue próximo da cota gratuita.
