---
title: "Ray tracing e BVH"
description: "Cadeia de construção, BLAS estáticas e travessia atual."
---

# Ray tracing / BVH

- Cadeia `0x16ef290 → 0x3260db0` (`Rehydrate`/`Build`/`Copy`); limpar `bit0`
  (`byte +3`) do cabeçalho CPU ao concluir `Rehydrate`.
- **~3.000 BLAS estáticas** empacotadas (`*_bvh4.rpf`) com nós `TRI0..TRI3`;
  **~50 BLAS + 5 TLAS** dinâmicos (`PERFORM_UPDATE`).
- Travessia atual em software (`CS_RaytracingResolve`, `CS_ScreenProbes_ActivateRays`,
  `image_bvh64_intersect_ray`).
