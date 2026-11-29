# O que falta mapear

Lista do que ainda precisa ser mapeado com o Ghidra (ou medido com o jogo
rodando) para completar a portabilidade nativa. É a frente de trabalho —
atualizada à medida que cada item cai.

## Bloqueios imediatos (Fatia 3 → 4)

| Item | O que falta |
|---|---|
| **Remoção do dispositivo (fatia3-24)** | `0x887A0005` logo no começo, na criação de recurso real. Suspeito principal: o novo *readback* de 3 pontos imediatamente antes do `Present`. Falta: `GetDeviceRemovedReason` + **DRED** (breadcrumbs e page fault) para saber qual comando derrubou a placa; conferir as barreiras do back buffer (RENDER_TARGET → COPY_SOURCE → PRESENT), a lista/fila usadas e o retângulo da cópia. |
| **CS `16db923895133b7f`** | Grupos `(5,5,33)`; raiz 0 com SRVs nulos (fmt 42); raiz 1 com SRV fmt 28 e UAV fora de faixa; CBV na área `0x8404`. Ainda **só é contado, não roda** — falta mapear a root signature e os bindings. |
| **Entrada** | Fazer o Enter / botão A chegar ao jogo (`RKP_ENTRADA_REAL`). Falta mapear como `GameInput.dll!#1` é consultado/despachado. |
| **`DIAG_PIXEL`** | Lê sempre `rgba=[0,0,0,0]` — falta mapear por que o readback não enxerga o pixel desenhado. |

## Fatias ainda a mapear/implementar

- **Fatia 4 — Listas agrupadas e cercas do Windows:** o agrupamento no
  `ExecuteCommandListsX` (`0x118`), as 5 filas (1 gráfica + 4 de cálculo), o
  remendo binário do laço `MWAITX` (`0x4fb0a50`/`0x4fb0ad0`), `BarrierGroups`
  (`0x490`), `SyncTop`/`SyncBottom`, `WriteValue`/`WaitValue` entre filas,
  `ExecuteIndirect`, `DispatchMesh`. **Pronta quando:** o mundo aparece na cela,
  `< 40` listas/quadro, 0 envios síncronos, 0 deadlocks.
- **Fatia 5 — Shaders completos:** os **27 wave64**, os **71 mesh**, o pré-filtro
  `2da4beb386509b77`, limpeza de `NaN`, cache DXIL + `ID3D12PipelineLibrary`.
- **Fatia 6 — Streaming nativo:** detiling 100% na GPU, `CreateReservedResource`
  + `UpdateTileMappings` (mips sob demanda), I/O assíncrono, corte da RAM
  duplicada do pool 3 (3.977 MiB) e auditoria da Lacuna 4.
- **Fatia 7 — Ampliação:** no plano RTX era **DLSS**; no alvo **RX 550** será
  **FSR** (sem NVIDIA). Mapear a interceptação de `ffxDispatch`
  (`amd_fidelityfx_loader_xbox.dll`, `kind 0x0001_0001` UPSCALE).
- **Fatia 8 — Ray tracing:** 8a (limpeza de `bit0` em `Rehydrate`, readback de
  `GetBVHCompactedSize`, remapeamento de 40 bits); 8b (DXR nativo). No **RX 550
  não há RT Cores** — RT por software ou fora do escopo.

## Ajuste de alvo (RX 550 vs RTX)

O mapeamento do Ghidra é o mesmo; o que muda por causa da RX 550:

| Área | Plano original (RTX 5060 Ti) | Alvo RX 550 (AMD) |
|---|---|---|
| Shaders | RDNA2 → NVIDIA (grupos de 32) | RDNA2 → **GCN4** (Polaris) |
| Ampliação | DLSS | **FSR** |
| Ray tracing | DXR em RT Cores | **software ou fora** (sem RT Cores) |
| VRAM | < 85% de 16 GB | **2 GB** — menus/cela viáveis; **cidade não cabe** |
| Mesh shaders | — | **sem** mesh shaders no hardware |

## Em andamento

O mapeamento dos itens acima está sendo estendido com o Ghidra (prioridade:
Fatia 4 — envio/cercas; o CS `16db`; a entrada; e o caminho da remoção do
dispositivo). Os resultados entram em `docs/conhecimento/` do projeto e são
refletidos aqui conforme caem.
