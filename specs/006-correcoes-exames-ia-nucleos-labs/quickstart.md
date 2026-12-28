# Quickstart & Validation Guide — Feature 006

**Feature**: `006-correcoes-exames-ia-nucleos-labs`  
**Date**: 2026-12-28

## Automated Verification Commands

Execute na raiz de `c:\Users\odair\Documents\Projetos\Saude_Familiar`:

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
```

**Expected outcome**: Zero erros de TypeScript (`core`, `web`, `mobile`), 100% dos testes passando (incluindo novos testes para extração de Laudo Evolutivo multi-data, Laudo Completo Delboni/DASA, classificação de erros Gemini, `globalLabs` e `defaultFamilyId`), e build limpo do Next.js.

## Firestore Rules Deployment (Obrigatório para `globalLabs`)

Após a implementação, publicar `firebase/firestore.rules` no projeto Firebase (`firebase deploy --only firestore:rules`) para ativar a coleção `globalLabs`.

## End-to-End Validation Scenarios

1. **Cadastro inline de laboratório no exame (`/exames`)**:
   - Abrir `+ Novo Exame / Laudo` → clicar em `+ Novo laboratório` → cadastrar `"Delboni Auriemo"` → clicar em `Salvar e Selecionar`.
   - Confirmar que o laboratório é salvo sem erro, selecionado no dropdown, e o modal do exame permanece aberto sem submeter antes da hora.
2. **Upload de múltiplos arquivos (`/exames`)**:
   - **Cenário A (Upload em Lote)**: clicar em `Upload em Lote (até 10)` e selecionar 2 PDFs → confirmar faixa `Upload em Lote: Arquivo 1 de 2` no modal → salvar o 1º exame → confirmar que o modal avança automaticamente para o `Arquivo 2 de 2` sem fechar.
   - **Cenário B (Múltiplos anexos no mesmo exame)**: dentro do modal, selecionar 2 arquivos no seletor → confirmar ambos listados com botão de remover → salvar exame e confirmar os 2 documentos anexados no card.
3. **Extração IA com Laudo Evolutivo e Laudo Completo (`/exames`)**:
   - Anexar um **Laudo Evolutivo** (2 páginas, 4 datas) → marcar consentimento → clicar `Extrair Biomarcadores com IA` → confirmar biomarcadores extraídos com suas respectivas datas (`measuredAt`) e valores PT-BR convertidos; salvar e conferir o gráfico de evolução populado com múltiplos pontos.
   - Anexar o **Laudo Completo** (7 páginas Delboni/Salomão Zoppi/DASA) → confirmar extração da data principal (`2026-08-29`), laboratório `Delboni / Salomão Zoppi / DASA`, solicitante e resultados sem erro falso de "arquivo ilegível".
4. **Núcleo Familiar Padrão (`/familia`)**:
   - Com 2+ núcleos, clicar em `Definir como padrão` no segundo núcleo → recarregar a página (`F5`) → confirmar que o aplicativo abre diretamente no núcleo definido como padrão.
5. **Laboratórios Globais (`/laboratorios` e `/exames`)**:
   - Cadastrar um laboratório no Núcleo A → alternar para o Núcleo B → confirmar que o laboratório aparece imediatamente no Núcleo B.
6. **Marcar / Desmarcar todos no Dossiê (`/dossie`)**:
   - Clicar em `Desmarcar todos` e confirmar todos os checkboxes desmarcados; clicar em `Marcar todos` e confirmar todos marcados (Web e Android).
