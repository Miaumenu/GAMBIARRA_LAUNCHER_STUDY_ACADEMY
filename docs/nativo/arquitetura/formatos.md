---
title: "Formatos"
description: "Texturas, compressão, áudio, conversões e a conclusão sobre BCPack."
---

# Formatos

- `crates/formatos` (próprio): `textura` (tiling/detiling **GFX10**), `bcpack`,
  `xma` (XMA2). A `addrlib` pública da AMD conta como especificação oficial só
  para o tiling GFX10.
- Conversões de formato recusadas pela NVIDIA: `D16_S8 → D24_S8`,
  `B5G5R5A1`/`B4G4R4A4 → RGBA8`, `R9G9B9E5 → RGBA16F`.
- `XCRDAPI.dll` (DirectStorage do console): `SetStagingBufferSize` 32 MiB +
  `zlib`/`BCPack`. `xg_xs.dll`: consultas de layout de textura.


## BCPack — conclusão confirmada

**Não existe decodificador de BCPack por software** no executável nem nas
DLLs do título — a descompressão BC1–BC7 é **delegada 100% ao hardware** de
DirectStorage do console. O código tem um caminho que preencheria um modo
BCPack a partir de um bloco chamado `"RDS5"`, mas **nenhum arquivo** desta
cópia do jogo contém esse bloco: todos os **1.356 de 1.357** dicionários de
texturas usam **zlib puro**. Decisão sobre como tratar BCPack (se aparecer
em outro build): **pendente**.
