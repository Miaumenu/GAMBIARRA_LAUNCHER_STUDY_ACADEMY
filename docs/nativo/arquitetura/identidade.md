---
title: "Identidade e imports"
description: "Executável, imports, TLS e DLLs próprias do título."
---

# Identidade e imports

- Executável: `game_scarlett_master.exe` v1.0.2.1 (base `0x140000000`).
- **587** imports no executável; **962** na pasta completa; mais a carga
  dinâmica oculta de `xgameruntime.dll`.
- `.pdata`/SEH: **299.257** entradas nativas. `.CRT$XLAV`.
- **TLS slot 0 (`gs:[0x58]`):** o jogo acessa `TEB->ThreadLocalStoragePointer[0]`
  direto em **17.845 pontos** (8.216 funções), sem nunca ler `_tls_index`. A
  solução final (ADR 0006) **não toca nenhuma instrução do jogo**: o próprio
  `.exe` do RKP é um iniciador mínimo cuja seção `.tls` reserva 64 KiB no slot 0
  que o Windows atribui a ele; um callback copia o modelo `.tls` do jogo (5.248
  bytes) para esse slot a cada thread nova. (Uma primeira tentativa, reescrever
  as 53.246 ocorrências por *thunks*, foi **abandonada** por violar a regra de
  integridade — ver [Auditorias](/nativo/auditorias).)
- DLLs próprias do título: `libHttpClient.GDK.dll`, `Bink2Scarlett.dll`,
  `XboxBvhBuilder.dll`, `amd_fidelityfx_loader_xbox.dll` (+ tardias).
- **Confirmado por PE (`dumpbin`, 29/11):** x64, Windows GUI, *large-address-aware*;
  10 seções (`.text` ~99,6 MB, `.data` ~68 MB, `.pdata` ~3,6 MB = **~299,5 mil
  entradas** → confirma os 299.257 `.pdata`/SEH, `.tls` de **5.249 B**, duas
  `.xbld`); entry point RVA `0x56A1EC8`. **O exe exporta um único símbolo:**
  `__XMemAllocationHooks__` (`0x06844380`). **Sem tabela de delay-import** — as
  cargas de `xgameruntime.dll` e `amd_fidelityfx_upscaler_xbox.dll` são
  `LoadLibrary` explícito. PDB GUID `{2A6912BA-…-44205044422E}`.
