---
title: "Modelo de memória"
description: "Pools, mapeamento nativo, invariantes e tipos de memória declarados."
---

# Modelo de memória gráfica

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

## Invariantes de memória comprovadas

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


## Tipos de memória declarados pelo jogo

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
