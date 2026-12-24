# Quickstart & Validation Guide: Fase 3 — Testes Integrados, Prontidão Operacional e Preparo de Publicação Gratuita

**Feature**: `003-fase-3-producao-qualidade` | **Date**: 2026-12-24

## 1. Validação Integrada Local (Comando Único)

```powershell
Set-Location "c:\Users\odair\Documents\Projetos\Saude_Familiar"
npm.cmd run verify:all
```

**Resultado esperado:**
- Todos os 8 portões (`core:typecheck`, `core:test`, `web:test`, `mobile:typecheck`, `mobile:test`, `readiness:security`, `web:build`, `mobile:bundle`) concluem com **0 erros** em menos de 3 minutos (`SC-001`).

## 2. Verificação de Prontidão de Produção

```powershell
# Diagnóstico seguro (não exige credenciais em Modo Demo)
npm.cmd run verify:readiness

# Validação estrita antes de publicar Web + APK real
node scripts/verify-readiness.mjs --strict
```

**Resultado esperado:**
- Relatório claro em `pt-BR` indicando exatamente o que está OK e o que falta configurar, sem exibir valores de chaves privadas.

## 3. Publicação Gratuita e Empacotamento Android

1. Siga [docs/DEPLOY_GRATUITO.md](../../docs/DEPLOY_GRATUITO.md) para configurar Firebase + Gemini API + Vercel Hobby + EAS APK (R\$ 0,00).
2. Execute o roteiro [docs/SMOKE_TEST_PRODUCAO.md](../../docs/SMOKE_TEST_PRODUCAO.md) no navegador e no celular Android.
3. Compartilhe [docs/MANUAL_FAMILIA.md](../../docs/MANUAL_FAMILIA.md) com o núcleo familiar.
