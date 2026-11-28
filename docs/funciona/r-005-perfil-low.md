---
title: R-005 Perfil low
---

# R-005 · Perfil low estável em placa de 2 GB

**Estado:** 🔁 Funcionou em 1 máquina · **Detalhes no estudo:** [Onde vai o quadro](/estudos/quadro)

## O que resolve

Com 2 GB de VRAM, a combinação padrão estoura a memória (`E_OUTOFMEMORY` aos ~260 s). Este perfil fica estável e chega ao mundo.

## Testado em

Radeon RX 550, Windows 10 19045, preset `amd-gcn-no-mesh`, build `diag` de 28/11/2026.

## Passo a passo

1. No preset, use `display_size = "1280x720"` e `texture_budget_mb = 700` (o preset atual já grava esses valores).
2. Reduza o buffer da emulação de mesh:
   ```powershell
   $env:GAMBIARRA_MESH_SCRATCH_MB = '32'
   ```

## Resultado esperado

| Teste | Resultado |
|---|---|
| Saída 720p, textura 1.400 MB | `E_OUTOFMEMORY` aos ~260 s (4.030 MB usados para 1.667 de orçamento) |
| **Saída 720p, textura 700 MB, mesh 32 MB** | **Estável 300 s; mundo alcançado no quadro 2.041** |

Também entra neste perfil: o processo desliga o "fantasma" de janela não respondendo do Windows (`DisableProcessWindowsGhosting`), que deixava a janela branca em quadros de mais de 5 s.

## Como conferir

Corrida de 300 s sem `E_OUTOFMEMORY` no log e a janela sem ficar branca.

## Como desfazer

Volte o preset ao padrão e tire `GAMBIARRA_MESH_SCRATCH_MB`.

## Reproduções

| Quem | Hardware | Resultado |
|---|---|---|
| (relatório) | Radeon RX 550 | ✅ |
