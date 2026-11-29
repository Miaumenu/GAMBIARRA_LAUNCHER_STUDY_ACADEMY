---
title: "Superfície D3D12.X"
description: "Exportações, layout das vtables, listas de comando e apresentação."
---

# Superfície gráfica D3D12.X

## Exportações de `d3d12_xs.dll` (3 no exe)

| Função | Export (RVA) | Chamada em |
|---|---|---|
| `D3D12ConfigureVirtualMemoryX` | `0x6793c08` | `0x1e1cfe0` |
| `D3D12SerializeVersionedRootSignature` | `0x6793c10` | — |
| `D3D12XboxCreateDevice` | `0x6793c18` | `0x2478440` (versão `0x0002_0004`, pede `ID3D12Device11`) |

## Layout novo das vtables (`ID3D12Device11`)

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

## Duas camadas de lista (correção do Ghidra)

- **Camada A** (do jogo): vtable estática de 96 slots `0x00..0x2f0` — versão
  gráfica em `0x61ed2c0`, de cálculo em `0x61ecfc0`.
- **Camada B** (real): `ID3D12GraphicsCommandList6` em `ctx+0x48`, vtable de 160
  slots. Slots `> 0x2f0` são exclusivos da lista real; ela **também** atende os
  ~55 métodos padrão entre `0x00` e `0x2b0` (35k–52k chamadas/quadro na cela).
- Invariantes obrigatórias: `Device+0x18 != 0`; `List+0x18..+0x38 == 0` (struct
  `>= 0x564` B); `Queue+0x10 == kind`; `GetDeviceRemovedReason(0x128) == S_OK`;
  `Fence::GetGpuAddress(0x60) -> AtomicU64`; `0x1b8`/`0x1c8`/`0x218 -> E_NOTIMPL`.

## Apresentação (sem `IDXGISwapChain` no console)

- Enumeração via DXGI (`IDXGIDevice → IDXGIAdapter → IDXGIOutput::GetDisplayModeList`).
- Ritmo pelos slots `0x270..0x288` do aparelho (`SetFrameIntervalX`,
  `ScheduleFrameEventX`, `WaitFrameEventX`, `GetFrameStatisticsX`).
- 1 ou 2 planos `ID3D12Resource` entregues em `Queue::PresentX(0x100)`.
