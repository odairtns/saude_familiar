# Checklist de Smoke Test em Produção — Web + Android

Execute este roteiro rápido (~10 minutos) logo após publicar a Web na Vercel e instalar o `.apk` Android no celular para validar 100% da integração real.

## 1. Autenticação e Núcleo Familiar
- [ ] **Web:** abrir a URL HTTPS da Vercel e entrar com sua conta real (Google ou E-mail/Senha).
- [ ] **Web:** criar o núcleo familiar real e cadastrar o primeiro perfil (ex.: titular ou filho) com tipo sanguíneo, alergias e (se criança) dados gestacionais/perinatais.
- [ ] **Android:** abrir o `.apk` instalado e entrar com a **mesma conta**.
- [ ] **Sincronização inicial:** confirmar que o mesmo núcleo familiar e o perfil criado na Web aparecem imediatamente no celular, com o selo do topo exibindo **Sincronizado**.

## 2. Sincronização Bidirecional e Modo Offline
- [ ] **Android → Web:** cadastrar uma consulta ou medicação no celular e confirmar que ela aparece ao recarregar a Web.
- [ ] **Modo Avião (Offline):** ativar o modo avião no celular, abrir o app e confirmar que o selo muda para **Offline** e que a ficha, alergias, medicações e exames continuam legíveis sem erro.
- [ ] **Retorno da rede:** desativar o modo avião, tocar no selo de sincronização → **Sincronizar agora** e confirmar o retorno para **Sincronizado**.

## 3. Fluxos Críticos Clínicos e Arquivos Privados
- [ ] **Exames + IA:** enviar 1 PDF ou foto de exame (< 10 MB), confirmar o aviso de privacidade, conferir os biomarcadores na tela de revisão, salvar e visualizar o gráfico de evolução com linhas `Mín`/`Máx`.
- [ ] **Anexo privado:** tocar no anexo salvo e confirmar a abertura legível.
- [ ] **Vacinas:** testar o registro com seletor de data e (opcional) a importação via foto da carteirinha.
- [ ] **Consultas:** testar seletor de data/hora, filtro de status (*Agendadas* / *Realizadas* / *Canceladas*), **Google Calendar** e **Outros (.ics)**.

## 4. Dossiê PDF, Convites e Privacidade (LGPD)
- [ ] **Dossiê PDF (Android):** abrir a aba **Dossiê**, tocar em **Compartilhar** (WhatsApp/Drive) e validar o PDF gerado (incluindo o aviso não-diagnóstico no rodapé); testar também **Salvar PDF**.
- [ ] **Convite Familiar:** na Web ou no Android (**Mais → Núcleo Familiar**), gerar um código de convite com papel `viewer` (somente leitura), aceitar com uma segunda conta e confirmar que o selo **Leitura** aparece no topo e os botões de criar/editar/excluir ficam ocultos.
- [ ] **Backup Portátil:** em **Privacidade / LGPD**, acionar **Exportar JSON** e verificar o arquivo estruturado gerado.
