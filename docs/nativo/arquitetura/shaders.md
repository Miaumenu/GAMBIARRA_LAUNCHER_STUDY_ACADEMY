---
title: "Shaders"
description: "Contagens, hashes e a causa exata dos shaders wave64 recusados."
---

# Shaders (contagens e hashes)

- **27 compute shaders wave64 recusados** (causa única: leitura/escrita em LDS
  dentro de ramo por lane, sem barreira):
  - **21 de 1 wave:** 2 cabelo, 5 água, 8 partículas GPU, 6 rastro de decalque.
  - **6 de várias waves:** 2 `BuildProjDecalTrail` (512t), 2 `DefragHeap` (128t),
    2 `CollectTriangles` (1024t).
- **71 mesh shaders** reprovados pelo validador DXIL (`> 32.768 B` de saída em
  variantes de personagens com fogo/respingo/decalque).
- **3 shaders FSR wave64 que não traduzem:** `50356ca7f6c32e63`,
  `5c93c7090d7e665b`, `5262fe7021046856`.
- Pré-filtro de transmissão **`2da4beb386509b77`** (`CS_AlphTransmissionPrefilterMip`,
  pele/olhos/roupa) — fonte de cor errada.
- **52 kernels da `XboxBvhBuilder.dll`:** somam só `0,97–1,16 ms/q` sem
  repetição (medido) — o gargalo aparente de `Box32Rehydration`/`Box16Rehydration`
  era repetição em massa por `bit0` não limpo no cabeçalho em RAM.


## Shaders wave64 — a causa exata e o caminho de correção

Os **27 compute shaders** recusados pela NVIDIA (mais os 3 do FSR)
compartilham **uma única causa**: leitura/escrita em memória compartilhada
(LDS) **dentro de um ramo por lane**, numa wave de 64 do console que vira
2 metades de 32 na NVIDIA. Para **21 dos 27** (grupos de uma wave só) já existe
uma forma exata no tradutor, mas é insegura hoje porque pode pôr barreiras
dentro de laços (até 640 de 738 barreiras medidas estavam dentro de laços).
Caminho de correção: um **verificador de barreiras** que prova, antes de
emitir, que as duas metades sempre tomam a mesma decisão em cada desvio. Os
6 shaders restantes (de várias waves, 128–1024 threads) precisam de uma
técnica adicional ("waves fantasmas"). A causa do pré-filtro de transmissão
de pele/olhos/roupa (cor errada) ainda **não foi confirmada** (3 hipóteses
testáveis, nenhuma provada).
