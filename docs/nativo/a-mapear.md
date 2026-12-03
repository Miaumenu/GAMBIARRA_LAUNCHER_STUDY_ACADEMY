# O que falta mapear

Lista-mestra de **tudo que ainda não foi mapeado/provado** para completar a
portabilidade nativa, reunida das pistas e problemas abertos espalhados pela
base de conhecimento. Cada item diz **como se resolve**:

- **[Ghidra]** — decompilação nova (precisa do projeto Ghidra na máquina de RE).
- **[jogo]** — medir com o título rodando (DRED, logs, contadores).
- **[PE]** — leitura passiva do executável (imports/ordinais/seções).
- **[projeto]** — implementar/ajustar no código do RKP, já com o que se sabe.

> **Nota de ambiente:** a engenharia reversa é feita na máquina da RTX (Ghidra
> 12.1.4 + JDK 21 + projeto `ghidra-motor`). Na máquina de estudo (RX 550) há só
> o código e os docs — então os itens **[Ghidra]** e **[jogo]** dependem da outra
> máquina ou do jogo rodando.

<NativoPainel secao="faltam" />

## 0. Bloqueio atual

- **Remoção do dispositivo (fatia3-24)** — `0x887A0005` logo no começo. Suspeito:
  o *readback* de 3 pontos imediatamente antes do `Present`; pista de caminho
  *cross-adapter* proibido. Falta `GetDeviceRemovedReason` + **DRED** (breadcrumbs
  e page fault) e conferir as barreiras do back buffer. **[jogo+DRED]**

## 1. Fatia 3 — fechar a primeira tela

- Heap de descritores visível à placa sem cópia por quadro (CBVs e vértices na
  área 32-bit `0x1004`/`0x1e86440`). **[projeto]**
- Topologia 17 no `5c93…` (hipótese RECTLIST do Xbox). **[Ghidra]**
- Ordem da tabela de raiz `8d0e`/`a4e7` (SRV antes do CBV, APPEND). **[Ghidra]**
- SRV `t2`: buffer ou textura, e conteúdo. **[Ghidra/jogo]**
- Nomes dos formatos Xbox 116–120 (`formato_xbox_para_pc`). **[Ghidra]**
- Bindings do CS `16db` (raiz 0 SRVs nulos fmt 42; raiz 1 UAV fora de faixa; CBV
  em `0x8404`) — traduzir e rodar o compute de pós-processamento. **[Ghidra+projeto]**
- Custo do slot 36 (`SetGraphicsRootDescriptorTable`). **[jogo]**
- Executar os desenhos de verdade (hoje só contados). **[projeto]**

## 2. Entrada — sair da tela inicial

- Como o exe consulta `GameInput!#1` e roteia para a UI: call sites, struct de
  estado, offsets dos botões, laço de poll, dependência de `XUser`. **[Ghidra+jogo]**

## 3. Fatia 4 — envio e cercas

- Quando a nossa cerca sobe vs. fim real na GPU. **[projeto]**
- Nº de buffers de tela (`0xa94390c`, parâmetros `+0x154`). **[jogo/log]**
- Quem libera bloco do Game Physical (`0x5b1a7d0`, objeto `0x71c2808`; fila
  `+0x5050`/`+0x5850`) e se espera cerca. **[Ghidra]**
- Membros do pool de 1.790 MiB (`0x75eae98`; criadores `0x1defed0`/`0x1f77e60`/
  `0x24709c0`) — são alvos de desenho? **[Ghidra]**
- Offset de slot +4 do Xbox vs. PC — conferir cada slot no disassembly antes do
  gancho. **[disasm]**
- Áreas D e E de `0x1e86440` (`0x75df148`/`0x75df150`) e `0x193de10` (4 MiB) —
  para quê. **[Ghidra]**

## 4. Fatia 5 — shaders 100% do zero

- Tabela exata de opcodes RDNA2 das famílias **MIMG/MUBUF/MTBUF**. **[manual AMD]**
- **27 compute wave64 recusados** (LDS em ramo por lane): os 21 de 1 wave (2
  cabelo, 5 água, 8 partículas, 6 decalque) e os 6 de várias waves
  (`BuildProjDecalTrail`, `DefragHeap`, `CollectTriangles`), + a solução
  (`paired`, `lds_init/exact/flags`, `s_min/s_max` SCC). **[Ghidra+projeto]**
- **71 mesh shaders** `>32.768 B` — mapear as saídas não lidas pelo PS por par
  `(MS,PS)` para poda. **[Ghidra+projeto]**
- Pré-filtro `2da4beb386509b77` (`CS_AlphTransmissionPrefilterMip`). **[jogo]**

## 5. Fatia 6 — streaming nativo

- Leituras de CPU no pool 3 (`0x2004`, 3.977 MiB) — separar cabeçalhos com fixup
  RAGE dos dados puros de GPU; cortar a cópia duplicada. **[Ghidra+jogo]**
- Detiling GFX10 na GPU por mip/página, validado byte a byte. **[projeto]**

## 6. Fatia 8 — ray tracing

- De que pool vêm as estruturas de raios (`BuildRaytracingAccelerationStructureBatched2X`,
  import `0x6793f88`) — decide quais pools não podem passar de `2^40`. **[Ghidra]**
- Nós `TRI0..TRI3` das ~3.000 BLAS estáticas (`*_bvh4.rpf`). **[Ghidra+projeto]**
- Remendo 2b: ponteiros de 40 bits das instâncias de 64 B (`0x16ef290`). **[projeto]**

## 7. Ajuste de alvo — RX 550 (AMD GCN4, 2 GB)

O plano acima mira uma RTX 5060 Ti 16 GB. Na RX 550, re-mapear o **alvo** (não o jogo):

| Área | Plano original (RTX) | Alvo RX 550 (AMD) |
|---|---|---|
| Shaders | RDNA2 → NVIDIA (DXIL wave32) | RDNA2 → **GCN4** (Polaris) |
| Ampliação | DLSS | **FSR** |
| Ray tracing | DXR em RT Cores | **software/compute** ou fora |
| VRAM | < 85% de 16 GB | **2 GB** — só menus/cela; cidade não cabe |
| Mesh shaders | — | **sem** no hardware — poda/compute |

## 8. Decisões pendentes (do dono do projeto)

- **BCPack:** confirmado que não há decodificador por software no jogo — a
  descompressão é 100% do hardware do console, e nenhum arquivo desta cópia usa
  o bloco que ativaria esse caminho (todos os dicionários de textura são zlib
  puro). Falta decidir **se/como** tratar BCPack caso apareça em outro build.
  **[decisão]**
- **Pré-filtro de transmissão** (pele/olhos/roupa, cor errada): 3 hipóteses
  testáveis levantadas, nenhuma confirmada ainda. **[jogo]**
- **`D3D12XboxCreateDevice` sempre devolve `S_OK`:** mesmo quando a criação
  real do dispositivo no PC falha — precisa propagar o erro de verdade.
  **[projeto]**

Ver também [Decisões de arquitetura](/nativo/decisoes) (as 12 ADRs) e
[Auditorias e correções](/nativo/auditorias) (o processo que garante a regra
"tudo do zero").
