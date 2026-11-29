---
title: "Shaders"
description: "Contagens e hashes de shaders recusados e reprovados."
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
