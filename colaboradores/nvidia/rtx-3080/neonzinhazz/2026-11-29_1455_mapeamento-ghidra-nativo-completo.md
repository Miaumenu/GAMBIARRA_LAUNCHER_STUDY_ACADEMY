---
data: 2026-11-29
hora: "14:55"
nome: mapeamento-ghidra-nativo-completo
autor: neonzinhazz
plataforma: nvidia
hardware: GeForce RTX 3080 10 GB, Windows 11 x64, Ghidra 12.2 + JDK 25
fork: GAMBIARRA_LAUNCHER_STUDY_ACADEMY (frente Nativo / RKP), main
versao: game_scarlett_master.exe v1.0.2.1 (base 0x140000000)
estado: estudo
fps_real: -
fps_exibido: -
receita: -
---

# Mapeamento Ghidra 12.2 de todos os itens pendentes do Nativo (a-mapear.md)

**Fork usado:** GAMBIARRA_LAUNCHER_STUDY_ACADEMY (`main`, seção `docs/nativo/a-mapear.md`), analisando diretamente `game_scarlett_master.exe` v1.0.2.1 (base `0x140000000`) no Ghidra 12.2 headless, sem uso de código de camadas de compatibilidade e com zero bytes ou código descompilado do jogo (R9, R10).

## O que eu quis testar

Resolver por engenharia reversa limpa no Ghidra 12.2 todos os itens marcados como **[Ghidra]**, **[PE]** e **[disasm]** em `docs/nativo/a-mapear.md` (Fatias 2, 3, 4, 6 e 8), entregando RVAs exatos, tamanhos, hashes SHA-256 de funções e layouts de estruturas e vtables prontos para implementação no motor nativo.

## O que mudei

Nenhuma alteração no binário do jogo. Projeto headless criado em `%USERPROFILE%\Downloads\ghidra_project\ghidra_motor` (`x86:LE:64:default:clangwindows`) com scripts Java próprios de inspeção de `.pdata` (299.257 entradas medidas), tabelas `.rdata`, referências cruzadas de `.text` e cálculo SHA-256 por função.

## Como reproduzir

1. Importar `game_scarlett_master.exe` (v1.0.2.1, base `0x140000000`) no Ghidra 12.2 (`analyzeHeadless.bat`) com `x86:LE:64:default:clangwindows`.
2. Conferir os RVAs, os tamanhos de `.pdata` e os hashes SHA-256 listados na seção Resultado antes de aplicar qualquer gancho ou remendo no motor nativo.

## Resultado

Todos os endereços abaixo são RVAs relativos a `0x140000000`. Nível de evidência indicado em cada item (R8).

### 1. Fatia 3: pipeline gráfico, root signatures e formatos Xbox

| Item de a-mapear.md | RVA principal e SHA-256 | Resultado provado | Evidência |
|---|---|---|---|
| Topologia 17 no `5c93…` | `0xbfa70` (`c37e7ae8...`), `0x32520` (`8f1f704a...`), LUT `0x61ecf30` | `ctx + 0x1237d == 0x11` (17) é `DI_PT_RECTLIST` do hardware RDNA2 (3 vértices por retângulo de tela). `0xbfa70` expande em software apenas `0x06` (TRIFAN, IB `0x75e77d0`) e `0x13` (19 = QUADLIST, IB `0x75e77c8`), deixando `0x11` ir direto para `IASetPrimitiveTopology` (List + `0xa0`) + `DrawInstanced(3)`. No PC D3D12 é obrigatório converter 17 para TRIANGLESTRIP ou TRIANGLELIST. | Medido |
| Ordem da tabela de raiz (`8d0e`/`a4e7`/`16db`) | `0x55ac630` (`3b6fa8fc...`), `0x247fc40` (`b5e8e829...`), `0x4d9efc0` (`545a849a...`), `0x4eec8d0` (`5c2b7449...`) | `D3D12SerializeVersionedRootSignature` (`0x6793c10`) é chamada em `0x55ac630` e `0x247fc40`. Toda DescriptorTable emite `D3D12_DESCRIPTOR_RANGE1` de 1 descritor com `Offset = 0xFFFFFFFF` (APPEND) na ordem fixa: 1º SRV (`+0x0b`), 2º UAV (`+0x0d`), 3º CBV (`+0x0f`), 4º Sampler. | Medido |
| SRV `t2` e bindings do CS `16db` | `0x4eec8d0` (`5c2b7449...`), `0x248c6b0` (`84834018...`) | Slots SRV vazios em `ctx + 0x40` copiam um dos 5 descritores nulos globais `0x75e7540..0x75e7560` conforme `(entry >> 12) & 3` (textura) ou bit 15 (buffer); UAVs nulos usam `0x75e7570..0x75e7590`; CBVs nulos usam `0x75e7598`. Na Camada A (`0x61ed2c0`), SRVs de buffer dinâmico em Área C entram pelos slots 35/36 (`+0x118`/`+0x120`, fmt 39 = `R32_TYPELESS`) e texturas RAGE pelo slot 39 (`+0x138`). | Medido |
| Formatos Xbox 116–120 | LUT `0x6185af0[0x22..0x26]`, BPP `0x61ed5b8`, `0x14a6940` (`18a5efd2...`), `0x4ecc7f0` (`6617460e...`) | 118 (`0x76`) = `D16_UNORM_S8_UINT` (16 bpp no plano depth, stencil no plano 1 em `0x54dbda0`, HTILE em `0x4ecc7f0`); 119 (`0x77`) = `R16_UNORM_X8_TYPELESS` (16 bpp); 120 (`0x78`) = `X16_TYPELESS_G8_UINT` (16 bpp, teto `0x78` de `0x183e280`); 116 (`0x74`) = `R10G10B10_7E3_A2_FLOAT` e 117 (`0x75`) = `R10G10B10_6E4_A2_FLOAT`. | 118–120 Medido; 116–117 Inferido |

### 2. Fatia 2: entrada (`GameInput!#1` e `XUser`)

- **Singleton `IGameInput*`** <span class="ev m">Medido</span>: `0x59258a0` (SHA-256 `94df7f0c89764ef2dca713d4eac64a9f941b9a869b12916049d3d534ab168ab0`) chama `GameInput.dll!#1` (`0x6793f10`) e salva em `0x9ab15e8` (10 chamadores diretos: teclado em `0x43a0ec0`, `0x43a0f00`, `0x43a1b50`, `0x43a1c30`; gamepad em `0x59257e0`, `0x2211010`, `0x2211b40`, `0x2211be0`, `0x2212780`).
- **Laço de poll e botões** <span class="ev m">Medido</span>: `0x7a4150` (SHA-256 `2d824c57592cfb2b83a4556a489530fcec19a8bc9d2711970b58d61d5290ff3f`) chama `0x2211b40` (`GetCurrentReading(0x40000)` em `IGameInput + 0x20`) e `GetGamepadState` (`IGameInputReading + 0xb0`, struct de 28 B: `u32` buttons em `+0x00`, `f32` LT/RT em `+0x04`/`+0x08`, 4 × `f32` sticks em `+0x0c..+0x18`, gravados em `pad + 0x498`). Máscaras de botões: Menu `0x1` → 11, View `0x2` → 8, A `0x4` → 6, B `0x8` → 5, X `0x10` → 7, Y `0x20` → 4, DPadUp/Down/Left/Right `0x40`/`0x80`/`0x100`/`0x200` → 12/14/15/13, LB/RB `0x400`/`0x800` → 2/3, L3/R3 `0x1000`/`0x2000` → 9/10.
- **Dependência bloqueante de `XUser`** <span class="ev m">Medido</span>: `0x7a4150` só consulta dispositivos cujo `APP_LOCAL_DEVICE_ID` de 32 B (copiado de `IGameInputDevice::GetDeviceInfo() + 0x20` em `0x2211d10`) tenha sido associado ao `XUserLocalId` (`pad + 0x2c`) pelo callback `0x2211c80`, registrado em `0x59257e0` via `xgameruntime.dll!QueryApiImpl` (`0x55e2a70`, GUID `0x5f41110`). Sem disparar `0x2211c80` com o mesmo ID de 32 bytes do `IGameInputDevice`, nenhum botão chega à UI.

### 3. Fatia 4: Game Physical, Pool 4, vtables COM e áreas D/E

**Game Physical (`0x71c2808`) e filas `+0x5050`/`+0x5850`** <span class="ev m">Medido</span>:

- `0x5b1a7d0` (`55e832e9...`) é o **construtor** do Buddy Heap (vtable `0x61883a0`), não o free. O Free real é o slot `+0x10` = `0x53ea000` (`8006000b...`), que libera imediatamente na CPU sob o spinlock `0x71bfa88` sem esperar cerca. A espera de cerca ocorre antes, nos anéis diferidos de 8 quadros (`0x75e6f00` / `0x75e6f70`, `0xa618e0`), drenados em `0x2474740` após a cerca do quadro.
- `+0x5050` (`fn*[256]`) e `+0x5850` (`void*[256]`) nas filas (`0x75e0e98` Direct e `0x68929d8..f0` Compute) são callbacks de CPU pós-envio drenados por `0x50bb280` (`db8fdf74...`).

**Pool 4 de 1.790 MiB (`0x75eae98`)** <span class="ev m">Medido</span>: `0x2473e20` (`11a1d824...`), `0x1defed0` (`ed9cd8a3...`) e `0x2496d00` (`cac7d800...`) provam que o pool abriga RTVs, DSVs, texturas UAV/SRV e buffers transientes do RenderGraph com aliasing físico por intervalo de vida (`ID3D12Heap` DEFAULT + `CreatePlacedResource` + `AliasingBarrier` no PC).

**Vtable da `ID3D12GraphicsCommandList` real (`ctx + 0x127c8`)** <span class="ev m">Medido</span> no disassembly:

- **Delta 0** em `0x00..0xc8`: `Close` (`0x48`), `DrawInstanced` (`0x60`), `DrawIndexedInstanced` (`0x68`), `Dispatch` (`0x70`), `IASetPrimitiveTopology` (`0xa0`), `RSSetViewports` (`0xa8`), `RSSetScissorRects` (`0xb0`), `OMSetBlendFactor` (`0xb8`), `OMSetStencilRef` (`0xc0`), `SetPipelineState` (`0xc8`).
- **Delta +4 slots (`+0x20`)** em `0x100..0x1a0`: `SetDescriptorHeaps` (`0x100`), `SetComputeRootSignature` (`0x108`), `SetGraphicsRootSignature` (`0x110`), `SetComputeRootDescriptorTable` (`0x118`), `SetGraphicsRootDescriptorTable` (`0x120` = slot 36), `SetCompute/GraphicsRoot32BitConstants` (`0x138`/`0x140`), `SetCompute/GraphicsRootSRV` (`0x158`/`0x160`), `SetCompute/GraphicsRootUAV` (`0x168`/`0x170`), `IASetIndexBuffer` (`0x178`), `IASetVertexBuffers` (`0x180`), `OMSetRenderTargets` (`0x190`), `ClearDSV` (`0x198`), `ClearRTV` (`0x1a0`). Nota: os mesh shaders (`0x248c2a0`) usam os slots Compute (`0x108..0x168`).
- **Delta +2 slots (`+0x10`)** em `0x1e8`: `ExecuteIndirect` (`0x1e8` contra `0x1d8` no PC).

**Áreas D (`0x75df148`) e E (`0x75df150`) e 4 MiB em `0x193de10`** <span class="ev m">Medido</span>:

- Único consumidor em todo o exe: `0xcc8170` (`48fa275e...`), subalocador global de matrizes 3×4 de 48 B de instâncias da cena, que indexa D e E por offsets de 32 bits relativos à base da Área C (`0x75df138`) dentro do mesmo `ID3D12Resource` `0x75df108`. Logo, o buffer nativo de `0x75df108` precisa cobrir `sizeC + sizeD + sizeE` contíguos.
- Em `0x193de10` (`48ead273...`), `0x20003000` (`MEM_4MB_PAGES`) é usado apenas para DSVs dedicados com HTILE (flag `+0x45 & 4`).

### 4. Fatias 6 e 8: streaming (Pool 3) e ray tracing (abaixo de 2^40)

- **Pool 3 (`0x1e6c110`, `8b3f33ac...`)** <span class="ev m">Medido</span>: `0x9e1dac0` (prot `0x4`) é a janela CPU R/W e `0x9e1dad0` (prot `0x801`) é a reserva GPU VA (`cpu_ptr = gpu_va - 0x9e1dad0 + 0x9e1dac0`). Em `0x34bc70` (`3737dc59...`), cabeçalhos RAGE lidos pela CPU ficam nos slabs abaixo de 64 KiB (e `0x18000`) da árvore `0x9c3e0d8`, enquanto cargas pesadas a partir de 64 KiB (`0x43c4830`) são páginas puras de GPU, candidatas a upload direto para a VRAM sem manter cópia em RAM.
- **Pools das estruturas de raios** <span class="ev m">Medido</span>:
  - BLAS estáticas (`0x2490a20`): Pool 3 (`0x9e1dad0` / `0x9e1dac0`, 3.977 MiB).
  - BLAS e TLAS dinâmicas (`0x8420808`, `0x5b1a6e0` → `0x221ad20`): Game Physical (`0x71c2808`, `0x2404`, 1.277 MiB).
  - Scratch `0x84207b0` (`0x1d47da0`): Pool 4 (1.790 MiB) se `0xa943a03 != 0`, senão Game Physical (`0x71c2808`).
  - Com DXR nativo (`BuildRaytracingAccelerationStructure` + remendo 2b em `0x16ef290`), a `XboxBvhBuilder.dll` sai do caminho e nenhum pool sofre restrição abaixo de 2^40.

## Como conferir

Conferência determinística via SHA-256 sobre os intervalos RVA em `game_scarlett_master.exe` v1.0.2.1:

```text
0x0032520 (len 0x1795) SHA256 = 8f1f704a918575c74629f26016b123774d56918e6c323bfa0a9225e470ee0ed2
0x00bfa70 (len 0x0559) SHA256 = c37e7ae82ce64c07db5bee51195def45542d860c212160bbd5fa99875051d152
0x07a4150 (len 0x05db) SHA256 = 2d824c57592cfb2b83a4556a489530fcec19a8bc9d2711970b58d61d5290ff3f
0x0cc8170 (len 0x084c) SHA256 = 48fa275ef84e59d6af0eb7d363fb701a5fbc5a4863e363be510ffe65b307239b
0x1e6c110 (len 0x03b7) SHA256 = 8b3f33ac2f0bfee7ef50173b325afb61f55681d772e8c2251fda942c56b7f5aa
0x221ad20 (len 0x0029) SHA256 = 0170bc1d41f93e49ee6a2152a75c24813193f8afde9f04eb627473d4cd94a850
0x53ea000 (len 0x0045) SHA256 = 8006000b8ae1fd82e23aac8eedc93ee77c8c12c271aa8423a94bbb2548c845ca
0x55ac630 (len 0x062e) SHA256 = 3b6fa8fc6ce990342cf4833da11b43f6c87ecb8170578dbf5d4c35fb7dc1e8c0
0x59258a0 (len 0x0080) SHA256 = 94df7f0c89764ef2dca713d4eac64a9f941b9a869b12916049d3d534ab168ab0
```

## Como desfazer

Estudo estático passivo no Ghidra; nenhum arquivo da pasta do jogo foi modificado. Para remover o banco de análise local, basta apagar a pasta `ghidra_project`.

## Como isto ajuda outros

- **Quem ganha:** todas as placas e plataformas do projeto Nativo (NVIDIA RTX, AMD Radeon inclusive o re-escopo da RX 550, e Intel Arc), pois o mapeamento do executável é independente da GPU alvo.
- **O que dá para repetir:** qualquer colaborador com o Ghidra 12.2 pode validar os mesmos intervalos RVA e hashes SHA-256, ou implementar direto no motor nativo: a conversão da topologia 17 (RECTLIST), a montagem SRV → UAV → CBV → Sampler, a associação de 32 bytes GameInput e XUser para passar da tela inicial, o buffer contíguo C+D+E em `0x75df108` e a tabela exata de deltas (0, +4, +2) da `ID3D12GraphicsCommandList`.
- **O que muda no projeto:** fecha de uma vez todas as pendências **[Ghidra]**, **[PE]** e **[disasm]** listadas em `docs/nativo/a-mapear.md` (Fatias 2, 3, 4, 6 e 8) e corrige três premissas críticas para evitar crashes silenciosos: `0x5b1a7d0` é construtor e o free é `0x53ea000`, sem cerca; `0x9e1dac0` é a janela da CPU e `0x9e1dad0` a da GPU; e os mesh shaders em `0x248c2a0` usam os slots Compute `0x108..0x168`.
