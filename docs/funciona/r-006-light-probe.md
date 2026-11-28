---
title: R-006 Diagnóstico da cena preta
---

# R-006 · Diagnóstico da cena preta com o light probe

**Estado:** 🔁 Funcionou em 1 máquina · **Detalhes no estudo:** [Cena preta e fator de lux](/estudos/cena-preta)

::: warning É ferramenta, não cura
Esta receita mostra a causa da cena preta. A correção (ligar a entrada do programa de lux como textura) ainda está em aberto: é a pauta [🔥 Q1](/pautas).
:::

## O que resolve

Mostra, quadro a quadro, as entradas e saídas dos programas de exposição e de lux do título. Na cena preta, a luz chega sã, e o fator de lux sai 0,00000.

## Testado em

Radeon RX 550, Windows 10 19045, build `diag` com o `lightprobe.rs` portado do fork Belobug-AMD-a-publier (GPL-3.0).

## Passo a passo

```powershell
cargo build --profile diag -p gambiarra-cli --features diagnostics
$env:GAMBIARRA_LIGHT_PROBE = "C:\caminho\lux.csv"
.\target\diag\gambiarra-cli.exe run "...\game_scarlett_master.exe" --execute --unimplemented zero
```

Para confirmar a causa, force o fator (só diagnóstico):

```powershell
$env:GAMBIARRA_FORCE_LUX = "1.0"
```

## Resultado esperado

| Sinal no CSV | Valor na cena preta |
|---|---|
| `avg_lum` (luminância média) | ~0,19 (sã) |
| `exp` (exposição anterior) | ~1,6 (sã) |
| `lux_in` (entrada do lux) | ~0,068 a 1,0 (sã) |
| **`lux` (fator de saída)** | **0,00000** |

Com `GAMBIARRA_FORCE_LUX`: desligado → preto; `1.0` → branco; `0.05` → imagem intermediária.

## Como conferir

A coluna `lux` do CSV. Defeito presente: `lux = 0` com as outras colunas sãs. Sinal de cura: `lux > 0` e variando por quadro, sem `GAMBIARRA_FORCE_LUX`.

## Como desfazer

Tire `GAMBIARRA_LIGHT_PROBE` e `GAMBIARRA_FORCE_LUX`.

## Reproduções

| Quem | Hardware | Resultado |
|---|---|---|
| (relatório) | Radeon RX 550 | ✅ |
