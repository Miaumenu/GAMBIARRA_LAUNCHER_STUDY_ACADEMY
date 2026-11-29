# Tudo que já foi mapeado (Ghidra)

Lista do que a engenharia reversa já estabeleceu sobre
`game_scarlett_master.exe` (versão **1.0.2.1**). Todos os endereços são **RVA
relativos à base `0x140000000`**. Nenhum byte ou código descompilado do jogo
está aqui — só endereços, hashes, contagens e descrições nossas.

## 1. Identidade e imports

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

## 2. Superfície gráfica D3D12.X

### Exportações de `d3d12_xs.dll` (3 no exe)

| Função | Export (RVA) | Chamada em |
|---|---|---|
| `D3D12ConfigureVirtualMemoryX` | `0x6793c08` | `0x1e1cfe0` |
| `D3D12SerializeVersionedRootSignature` | `0x6793c10` | — |
| `D3D12XboxCreateDevice` | `0x6793c18` | `0x2478440` (versão `0x0002_0004`, pede `ID3D12Device11`) |

### Layout novo das vtables (`ID3D12Device11`)

Fila/aparelho ganham **+2 slots a partir de `0x70`**; a lista ganha **+2 a
partir de `0x1d8`**:

| Método | Slot | Método | Slot |
|---|---|---|---|
| `Signal` | `0x80` | `WaitValue32/64` | `0x248`/`0x250` |
| `Wait` | `0x88` | `CopyTextureRegionX` | `0x2a8` |
| `CopyPageMappingsBatchX` | `0xf8` | `CopyResourceX` | `0x2b0` |
| `PresentX` | `0x100` | `DispatchMesh` | `0x408` |
| `ExecuteCommandListsX` | `0x118` | `SyncTop`/`SyncBottom` | `0x418`/`0x420` |
| `ExecuteIndirect` | `0x1e8` | `ResetX` | `0x458` |
| `WriteValue32/64` | `0x238`/`0x240` | `BarrierGroups` | `0x490` |
| | | `AllocateUpload` | `0x4a0` |

### Duas camadas de lista (correção do Ghidra)

- **Camada A** (do jogo): vtable estática de 96 slots `0x00..0x2f0` — versão
  gráfica em `0x61ed2c0`, de cálculo em `0x61ecfc0`.
- **Camada B** (real): `ID3D12GraphicsCommandList6` em `ctx+0x48`, vtable de 160
  slots. Slots `> 0x2f0` são exclusivos da lista real; ela **também** atende os
  ~55 métodos padrão entre `0x00` e `0x2b0` (35k–52k chamadas/quadro na cela).
- Invariantes obrigatórias: `Device+0x18 != 0`; `List+0x18..+0x38 == 0` (struct
  `>= 0x564` B); `Queue+0x10 == kind`; `GetDeviceRemovedReason(0x128) == S_OK`;
  `Fence::GetGpuAddress(0x60) -> AtomicU64`; `0x1b8`/`0x1c8`/`0x218 -> E_NOTIMPL`.

### Apresentação (sem `IDXGISwapChain` no console)

- Enumeração via DXGI (`IDXGIDevice → IDXGIAdapter → IDXGIOutput::GetDisplayModeList`).
- Ritmo pelos slots `0x270..0x288` do aparelho (`SetFrameIntervalX`,
  `ScheduleFrameEventX`, `WaitFrameEventX`, `GetFrameStatisticsX`).
- 1 ou 2 planos `ID3D12Resource` entregues em `Queue::PresentX(0x100)`.

## 3. Modelo de memória gráfica

O jogo declara o papel de cada pool nos bits de proteção de `XMemVirtualAlloc`.
Cada pool vira o tipo de memória nativo do PC de quem escreve/lê, **sem cópia**:

| Pool / Proteção | Tamanho | Uso real | Mapeamento nativo |
|---|---|---|---|
| `0x4` (`0x21`/`0x181`), janela `0x9e1dad0` | 16 GiB CPU | RAM + janela CPU de streaming | RAM (`VirtualAlloc`) |
| `0x801` (`0x3`), janela `0x9e1dac0` | 16/24 GiB | Reserva de endereços da placa | Espaço lógico reservado |
| `0x22004` (`0x183`) | **1.614 MiB** | Heaps de objetos pequenos (sem recurso GPU) | RAM comum |
| `0x2004` + `0x42000` (`0x23`) | **3.977 MiB** | Streaming de texturas/malhas/BVHs | Metadados em RAM; dados sobem via `UPLOAD` para `DEFAULT`/reserved |
| `0x2404` (`0x283`) | **1.277 MiB** | Buffers pequenos escritos todo quadro | Anel `GPU_UPLOAD`/`UPLOAD` + `DEFAULT` |
| `0x2404` + `0x42000` (`0x23`), Pool 4 | **1.790 MiB** | Alvos de desenho só-GPU com apelido | `CreatePlacedResource` + `AliasingBarrier` |
| `0x42404` (`0x283`) | 64 KiB | Valor das cercas lido pela CPU | `AtomicU64` em RAM |
| Áreas 32-bit A–E (`0x27`) | **185 MiB** | A+B ~11 MiB descritores; **C (`0x8404`) ~27 MiB** constantes/vértices/indiretos | A+B → `DescriptorHeap`; C → anel `GPU_UPLOAD` inteiro |

### Invariantes de memória comprovadas

- **Sem máscara de 40 bits no exe:** as 4 ocorrências de `0xFFFFFFFFFF` são
  sentinelas de dados. **Só a `XboxBvhBuilder.dll`** (RVAs `0xc8f0` e `0x7e00`
  na DLL) exige endereços `< 2^40`. Pool 4, anel C e `DEFAULT` usam
  `GetGPUVirtualAddress()` de 64 bits.
- **Regra dos 2 quadros à frente:** no máximo 2 quadros em voo (`0x2474740`,
  anel de 2 em `0x75ddb60`); devolve páginas de C por cerca
  (`0x24749d0`/`0x2474880`); agenda liberações por `n` quadros (`0xa618e0(n)`,
  anéis de 8 em `0x75e6f00`/`0x75e6f70`).
- **Caminhos proibidos (medidos):** nunca `UpdateTileMappings` sobre
  `OpenExistingHeapFromFileMapping` (derruba o driver com `0x887A0005`); nunca a
  GPU ler heaps quentes na RAM pela PCIe; nunca ler de volta `GPU_UPLOAD` pela
  CPU (emitir `_mm_sfence` antes do envio).

## 4. Os três remendos no executável

### Remendo 1 — Alocadores por quadro da área C (Fatia 3)

Substituição **integral** da área C (nunca parcial). Pontos mapeados:

| RVA | Papel |
|---|---|
| `0x378c0` | Constantes gráficas (trampolim `0x4e3d460`, aux. `0x4d9f3e0`, `0x4da8e70`) |
| `0x4c100` | Constantes de cálculo (trampolim `0x4e6b930`) |
| `0x517a290` | Vértices dinâmicos |
| `0x4f4210` | Passagem para cópia na placa (trampolim `0x52dd400`, buffer `0x75df108`) |
| `0x4d9f510`, `0x4eeccb0` | SRVs dinâmicos |
| `0x248cbe0`..`0x248d500`, `0x248d6d0`, `0x555e570` | Argumentos de `ExecuteIndirect` |

Globais reais de C: base CPU `0x75df1b8`, base GPU `0x75df138`/`0x75df140`,
tamanho `u64` `0x75df168`, flag pronto `0x75df0e0`, **tamanho de página
`0x75df1cc`** (não `0x75df160`). Invariante: `0x378c0` precisa devolver o
ponteiro dentro de C (271 chamadores entregam o retorno a
`0x4da8e20 → 0x6b10 → 0x4da9f50`, contagem de referências).

### Remendo 2 — Ponteiros de 40 bits (Fatias 3/6 e 8b)

- **2a (F3/6):** janela dupla de streaming `0x9e1dad0` (CPU) → `0x9e1dac0` (GPU,
  tamanho `0x9e1dac8`), e endereços gravados em constantes de passe.
- **2b (F8b — DXR):** ponteiros de raiz/instância em BVH/TLAS/BLAS
  (`0x16ef290 → 0x3260db0 → 0x2490110/0x24908f0/0x2490a20`; pares de cálculo
  `0xfe4e50/0xbd96a0/0xea6c60`), trocados por `GetGPUVirtualAddress()` de 64 bits.

### Remendo 3 — A cerca `MWAITX` (u64 honesto em F3; binário em F4)

- `u64` de `Fence::GetGpuAddress(0x60)` só sobe após o `ID3D12Fence` real
  completar (atende os ~30 leitores sem bloqueio em `0x4dad000 → 0x4dad040`,
  teste do bit 55 `bt reg, 37h`).
- Remendo binário do laço `MONITORX`/`MWAITX` + `Sleep(0)` em
  **`0x4fb0a50`/`0x4fb0ad0`** (dorme via `0x4fb0e90`) → espera em evento do
  `ID3D12Fence`; liberação adiada `0xa618e0(n)` amarrada à cerca real.
  Fechamento de quadro inteiro em `0x2474740` (chamado por `0x24846d0`).

> **Política SHA-256:** todo remendo confere o hash de **todas** as funções do
> ponto antes de escrever; se qualquer um divergir, não grava nenhum byte,
> registra RVA + hash esperado/encontrado e encerra limpo.

## 5. Shaders (contagens e hashes)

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

## 6. Formatos

- `crates/formatos` (próprio): `textura` (tiling/detiling **GFX10**), `bcpack`,
  `xma` (XMA2). A `addrlib` pública da AMD conta como especificação oficial só
  para o tiling GFX10.
- Conversões de formato recusadas pela NVIDIA: `D16_S8 → D24_S8`,
  `B5G5R5A1`/`B4G4R4A4 → RGBA8`, `R9G9B9E5 → RGBA16F`.
- `XCRDAPI.dll` (DirectStorage do console): `SetStagingBufferSize` 32 MiB +
  `zlib`/`BCPack`. `xg_xs.dll`: consultas de layout de textura.

## 7. Ray tracing / BVH

- Cadeia `0x16ef290 → 0x3260db0` (`Rehydrate`/`Build`/`Copy`); limpar `bit0`
  (`byte +3`) do cabeçalho CPU ao concluir `Rehydrate`.
- **~3.000 BLAS estáticas** empacotadas (`*_bvh4.rpf`) com nós `TRI0..TRI3`;
  **~50 BLAS + 5 TLAS** dinâmicos (`PERFORM_UPDATE`).
- Travessia atual em software (`CS_RaytracingResolve`, `CS_ScreenProbes_ActivateRays`,
  `image_bvh64_intersect_ray`).

## 8. Fatias já concluídas (no desenho)

| Fatia | O que ficou pronto |
|---|---|
| **0** | Esqueleto do workspace, docs, base de conhecimento |
| **1a** | Censo: 587/962 imports; guarda `.rkp-raiz`; `verificador` |
| **1b** | Carregador PE: TLS slot 0, `.pdata`, DLLs do título, trampolins |
| **1c–1d** | Sistema de PC: `G:`/`T:`, `xmem`, rede OFF, `XCRDAPI`, áudio, `xg_xs` |
| **1e** | D3D12.X registrador: 3 exports + 16 tipos COM no layout novo |
| **2** | Primeiro quadro: `ID3D12Device`, janela, swapchain, `ClearRTV` |
| **3** | Recursos nativos na VRAM, 3 remendos, **primeira imagem real** ("SELETOR DE CONTA") |

## 9. Resultados medidos — os dois números mais fortes

Estas medições vêm de aplicar as correções do motor nativo **dentro da camada
de emulação ainda ligada** (antes de ela ser substituída por completo) — ou
seja, já provam o ganho real do raciocínio nativo, com dado de verdade.

- **Reidratação de BVH (ray tracing): 5,5–7,4× menos tempo de comandos na GPU.**
  A causa raiz medida: **66,8% de todas as reidratações eram repetições** de
  quadros anteriores (picos de até 99,6–100%) — a camada nunca copiava de volta
  a árvore já desempacotada, então os shaders de reidratação rodavam de novo
  sobre dado que já estava pronto, com laços chegando a 119 ms num único
  disparo. Parar essa repetição sozinha (sem reescrever nenhum shader) derrubou
  o tempo de comando na placa de **201–272 ms/quadro para 35–37 ms/quadro**.
- **Juntar listas de comando: 6,5× menos listas por quadro.** De 217–239 para
  **33–36** listas/quadro; `listas vivas no host` caiu de 1.465 para 333–341;
  a ocupação útil do relógio da placa subiu de 16–23% para **46–67%**. Um bug
  encontrado e corrigido no processo: `OMSetBlendFactor(NULL)` no D3D12 real
  — a especificação oficial da Microsoft define `NULL` como `{0,0,0,0}` no
  D3D12 (era `{1,1,1,1}` no D3D11; o driver da NVIDIA desreferencia sem checar).

## 10. O executável por dentro (threads, pools, config)

- **15 threads de trabalho fixas** no boot, independente do número de núcleos:
  8 de prioridade mais alta, 5 de prioridade alta, 1 crítica, 1 de prioridade
  mínima. A thread de render cria **5 threads "Subrender"** (6 gravadores em
  paralelo no total). **Só 1 thread** envia comandos à GPU.
- O console alvo das medições (Series S) tem **14 processadores lógicos em
  2 grupos** (0–7 e 8–13); pool físico principal de **3,88 GiB**; a versão
  Series X usa **6,09 GiB**.
- Configuração do jogo (`gameconfig`) é lida por **hash Jenkins "um de cada
  vez"** (semente 0, sem mistura final, nomes normalizados para minúsculas) —
  **1.324 consultas** identificadas por nome batido (`Vehicles`, `Peds`,
  `fragInstGta`, `phInstGta`, entre outros).
- Constantes de pool de memória por console: Series S `0xF8900000`
  (3,88 GiB); Series X `0x185C00000` (6,09 GiB).

## 11. As duas camadas de "lista de comando" (correção importante)

Uma análise inicial do Ghidra havia **confundido os slots** e inflado a
contagem de métodos D3D12.X. A análise completa corrigiu: existem **duas**
classes de lista entre o jogo e a GPU real —

- **Camada A (do próprio jogo):** vtable **estática** de 96 slots, `0x00..0x2f0`.
- **Camada B (a lista real do D3D12.X):** vtable **dinâmica**, com os métodos
  exclusivos acima de `0x2f0` (`DispatchMesh` em `0x408`, `BarrierGroups` em
  `0x490`, etc. — ver a tabela na seção 2).

Achado adicional: fechar uma lista (RVA `0x4da9e70`) **zera todo o estado de
ligação do contexto** (heaps, caches, sub-alocador) e leva junto a fila de
eventos de sincronia — por isso **juntar listas exige repor esse estado**
manualmente, não é só concatenar comandos.

## 12. Tipos de memória declarados pelo jogo

O jogo **declara** o papel de cada alocação nos bits de proteção do
`XMemVirtualAlloc` — hoje só o bit de "escrita combinada" (`0x400`) é usado
pela camada de emulação. Medido (Series S): o pool **Game Virtual**
(`0x22004`/`0x183`, 1.162 MiB) responde por **100% dos acertos** de
`IASetVertexBuffers`/`IASetIndexBuffer` (é geometria de verdade); o pool
**Game Physical** (`0x2404`/`0x283`, 1.277 MiB) tem **zero** acertos de
entrada de vértice. Consequência medida: **3,7–6 GB de cópias** ficam
duplicadas em memória "compartilhada", e a placa fica 88–100% ocupada
gastando só 50–76 W de um limite de 180 W — ocupada **esperando dado**, não
processando.

## 13. Shaders wave64 — a causa exata e o caminho de correção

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

## 14. BCPack — conclusão confirmada

**Não existe decodificador de BCPack por software** no executável nem nas
DLLs do título — a descompressão BC1–BC7 é **delegada 100% ao hardware** de
DirectStorage do console. O código tem um caminho que preencheria um modo
BCPack a partir de um bloco chamado `"RDS5"`, mas **nenhum arquivo** desta
cópia do jogo contém esse bloco: todos os **1.356 de 1.357** dicionários de
texturas usam **zlib puro**. Decisão sobre como tratar BCPack (se aparecer
em outro build): **pendente**.

## 15. Bugs de ABI corrigidos no caminho (D3D12.X)

A convenção de chamada do D3D12.X do Xbox GDK **difere da normal** em vários
pontos (muitos métodos usam `sret`, retorno por ponteiro, com `RCX`/`RDX`
trocados em relação ao D3D12 comum do PC). Bugs encontrados e corrigidos ao
longo das fatias 1–2: slot errado em `CreateCommandListX` (causava `int3`);
`GetResourceAllocationInfo` com argumentos trocados corrompendo a vtable;
`CreatePagePoolX` nunca gravando sua saída; `Resource::GetDesc` com `RCX`/`RDX`
invertidos **sobrescrevendo o próprio objeto** (achado com registradores de
depuração de hardware, DR0–DR3). `D3D12XboxCreateDevice` hoje devolve `S_OK`
mesmo que a criação real do dispositivo no PC falhe — listado como correção
pendente.

## 16. Comparação com outro fork (Leonida/mandy, GPL-3.0, só leitura)

Comparação de **só leitura** (nunca portado — ver [ADR 0003](/nativo/decisoes))
com outro projeto de compatibilidade, para aprender com as prioridades dele:
(1) copiar dado **no lugar certo do próprio jogo** sem esperar cópias
pendentes resolve boa parte de uma espera de ~90 ms/quadro medida lá; (2)
atualizar só as páginas de memória que **realmente mudaram** (um mapa de bits)
em vez de varrer tudo; (3) a forma "pareada" de tratar wave64 (cada thread da
GPU processa as 2 metades do console ao mesmo tempo, numa wave de 32 só,
sem troca entre elas) — **o próprio fork de origem não usa essa técnica na
água**, por dar imagem errada lá.
