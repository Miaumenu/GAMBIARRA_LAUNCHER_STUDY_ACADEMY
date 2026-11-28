---
title: R-003 Emulação de mesh
---

# R-003 · Emulação de mesh shaders via compute

**Estado:** 🔁 Funcionou em 1 máquina · **Detalhes no estudo:** [Compatibilidade](/estudos/compatibilidade)

## O que resolve

Placas sem mesh shaders não executam cerca de 35% dos shaders do título, quase toda a geometria do mundo. A emulação roda cada mesh shader como compute na própria GPU e desenha o resultado com um vertex shader leitor.

## Testado em

Radeon RX 550 (sem mesh shaders), Windows 10 19045, build `diag` de 28/11/2026.

## Passo a passo

1. A emulação vem ligada. Para placas de 2 GB, reduza o buffer:
   ```powershell
   $env:GAMBIARRA_MESH_SCRATCH_MB = '32'
   ```
2. Rode o título até o mundo.

## Resultado esperado

| Medida | Sem emulação | Com emulação |
|---|---|---|
| Draws por quadro | ~280 | 2.000–5.000 |
| Uso da GPU | ~24% | 80–96% |
| Estabilidade | o próprio título encerra o processo por quadros de 5–7 s | 270 s sem crash |

## Como conferir

A contagem de draws por quadro no log sobe para a casa dos milhares, e cerca de 150 pipelines de mesh aparecem como emulados e aceitos.

## Como desfazer

```powershell
$env:GAMBIARRA_MESH_EMULATION = '0'
```

## Reproduções

| Quem | Hardware | Resultado |
|---|---|---|
| (relatório) | Radeon RX 550 | ✅ |
