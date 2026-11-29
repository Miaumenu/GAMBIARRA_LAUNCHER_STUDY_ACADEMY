---
title: "Formatos"
description: "Texturas, compressão, áudio e conversões de formato."
---

# Formatos

- `crates/formatos` (próprio): `textura` (tiling/detiling **GFX10**), `bcpack`,
  `xma` (XMA2). A `addrlib` pública da AMD conta como especificação oficial só
  para o tiling GFX10.
- Conversões de formato recusadas pela NVIDIA: `D16_S8 → D24_S8`,
  `B5G5R5A1`/`B4G4R4A4 → RGBA8`, `R9G9B9E5 → RGBA16F`.
- `XCRDAPI.dll` (DirectStorage do console): `SetStagingBufferSize` 32 MiB +
  `zlib`/`BCPack`. `xg_xs.dll`: consultas de layout de textura.
