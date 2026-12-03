---
title: "Os três remendos"
description: "Os três pontos do executável que assumem a memória única do console."
---

# Os três remendos no executável

Só existem **três** pontos onde o código do jogo assume a memória única do
console. Cada remendo confere o **SHA-256 de todas as funções envolvidas antes
de tocar em qualquer byte**; se divergir, não grava nada, registra o RVA e os
hashes e encerra limpo. Detalhe em [Tudo que foi mapeado](/nativo/mapeado) e o
porquê de cada escolha em [Decisões de arquitetura](/nativo/decisoes).


## Remendo 1 — Alocadores por quadro da área C (Fatia 3)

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

## Remendo 2 — Ponteiros de 40 bits (Fatias 3/6 e 8b)

- **2a (F3/6):** janela dupla de streaming `0x9e1dad0` (CPU) → `0x9e1dac0` (GPU,
  tamanho `0x9e1dac8`), e endereços gravados em constantes de passe.
- **2b (F8b — DXR):** ponteiros de raiz/instância em BVH/TLAS/BLAS
  (`0x16ef290 → 0x3260db0 → 0x2490110/0x24908f0/0x2490a20`; pares de cálculo
  `0xfe4e50/0xbd96a0/0xea6c60`), trocados por `GetGPUVirtualAddress()` de 64 bits.

## Remendo 3 — A cerca `MWAITX` (u64 honesto em F3; binário em F4)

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
