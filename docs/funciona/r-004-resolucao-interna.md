---
title: R-004 Resolução interna
---

# R-004 · Resolução interna em 720p

**Estado:** 🔁 Funcionou em 1 máquina · **Detalhes no estudo:** [Onde vai o quadro](/estudos/quadro)

## O que resolve

O título renderiza internamente em 1080p mesmo quando a saída é menor. Forçar a resolução interna corta o custo por pixel.

## Testado em

Radeon RX 550, Windows 10 19045, build `diag` de 28/11/2026.

## Passo a passo

```powershell
$env:GAMBIARRA_RENDER_SIZE = '1280x720'
```

## Resultado esperado

| Medida | 1080p interno | 720p interno |
|---|---|---|
| ms por quadro | 2.196 | 1.544 |
| GPU ocupada (ms) | 1.652 | 802 |

Baixar ainda mais (360p) quase não ajuda: abaixo de 720p o custo não está nos pixels ([4.4](/estudos/quadro)).

## Como conferir

O `dispatch` dos passes de tela deixa de cobrir 1920×1080 (`dispatch 15×270×1`) e o tempo de GPU por quadro cai à metade.

## Como desfazer

Tire a variável `GAMBIARRA_RENDER_SIZE`.

## Reproduções

| Quem | Hardware | Resultado |
|---|---|---|
| (relatório) | Radeon RX 550 | ✅ |
