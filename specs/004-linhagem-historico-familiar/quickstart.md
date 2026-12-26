# Quickstart & Validation Guide: Linhagem (Ramo Materno / Paterno) no Histórico Familiar

**Feature**: `004-linhagem-historico-familiar` | **Date**: 2026-12-26

## 1. Validação Automatizada

```powershell
Set-Location "c:\Users\odair\Documents\Projetos\Saude_Familiar"
npm.cmd --workspace=@saude-familiar/core test
npm.cmd --workspace=@saude-familiar/mobile test
npm.cmd --workspace=@saude-familiar/mobile run typecheck
npm.cmd --workspace=@saude-familiar/web test
```

**Resultado esperado:**
- Testes de inferência, formatação sem redundância, agrupamento por linhagem e cópia entre irmãos (distinguindo bisavô materno vs. paterno) passam 100%.
- Teste do Dossiê HTML/PDF confirma exibição limpa com ramo sem duplicar rótulos.

## 2. Validação Manual (Web + Android)

1. Abra **Histórico Familiar** (Web `/historico-familiar` e Android **Mais → Histórico Familiar**).
2. Selecione **Outro** → digite `"Bisavô"`, escolha **Hipertensão** e selecione **Lado Paterno (Pai)** → Salve.
3. Repita para `"Bisavô"` com **Lado Materno (Mãe)** → confirme que ambos aparecem em grupos separados (`Bisavô — Lado Paterno` e `Bisavô — Lado Materno`).
4. Teste os chips de filtro **Todos**, **Lado Materno**, **Lado Paterno** e **Direto / Outros**.
5. Abra o **Dossiê** e confirme que ambos os ramos aparecem claramente sem textos duplicados como *"Avô Materno — Lado Materno"*.
