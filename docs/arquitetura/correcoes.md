---
title: "Correções do estudo"
description: "O que os documentos de origem desta seção afirmavam errado, o que vale de fato e onde está a prova."
---

# Correções do estudo

Esta seção nasceu de dois documentos de estudo (o *Prompt de estudo completo* e o *Framework HAL de tradução de API*). Conferidos contra o [nosso mapeamento](/nativo/mapeado), os **headers públicos do Xbox-GDK** e o código do GambiarraLauncher (`gambiarra-hle`, `gambiarra-gpu`), vários pontos não se sustentam. Esta página lista cada um. As outras páginas da seção já seguem a coluna **O que vale**.

::: warning Regra
Quando um documento de estudo e o mapeamento discordarem, vale o mapeamento. Quando o mapeamento e o código do motor discordarem, abre-se uma [auditoria](/nativo/auditorias).
:::

## Identidade e entrada

| O estudo dizia | O que vale | Prova |
|---|---|---|
| `XUserLocalId` tem **32 bytes**; o proxy copia 32 bytes | `XUserLocalId` é `struct { uint64_t value; }`, **8 bytes**. Copiar 32 bytes corrompe 24 bytes de pilha do chamador | `XUser.h` público; `xuser.rs` (`get_local_id(.., out: *mut u64)`) |
| `xgameruntime.dll` exporta `XUserGetLocalId`, `XUserGetState`… e um proxy pode substituí-las | O jogo **não importa** `xgameruntime.dll`: um *stub* linkado no título a carrega com `LoadLibraryExA` e pede, a cada chamada, um objeto COM ao `QueryApiImpl` (GUID do provedor + GUID da interface). As funções `XUser*` não são exportações da DLL | [Identidade e imports](/nativo/arquitetura/identidade) ("sem tabela de delay-import"); `xgameruntime.rs` |
| Um ID fixo de 32 bytes "valida" o usuário | O motor responde como **console offline com um usuário local**: conectado, nunca convidado, ID de 64 bits estável. Pedido de token devolve o erro documentado `0x89245111` (falha ao obter token) | `xuser.rs` (`FAILED_TO_GET_TOKEN`) |
| Sem `APP_LOCAL_DEVICE_ID` associado ao usuário, a UI não aceita entrada | **Não confirmado.** O motor não associa nenhum dispositivo ao usuário e a entrada funciona. `APP_LOCAL_DEVICE_ID` (32 bytes) existe, mas identifica o *dispositivo* no GameInput, não o usuário | `xuser.rs` ("No input device is associated with the user"); `GameInput.h` público |
| Máscaras: DPad 0x1/0x2/0x4/0x8, LB 0x100, RB 0x200 (sobrepostas a A e B) | `GameInputGamepadButtons`: Menu `0x1`, View `0x2`, A `0x4`, B `0x8`, X `0x10`, Y `0x20`, DPad ↑ `0x40` ↓ `0x80` ← `0x100` → `0x200`, LB `0x400`, RB `0x800`, L3 `0x1000`, R3 `0x2000`. Gatilhos e analógicos são `float`, não botão | `GameInput.h` público; `gameinput.rs` (`LEFT_SHOULDER = 0x400`) |

## Gráficos (VTable)

| O estudo dizia | O que vale | Prova |
|---|---|---|
| Lista de comando: **+4 slots a partir de `0x100`**, +2 em `ExecuteIndirect` | Aparelho e fila: **+2 slots a partir de `0x70`**. Lista: **+2 a partir de `0x1d8`** (`ExecuteIndirect` em `0x1e8`). Os números do estudo vieram da primeira análise do Ghidra, que confundia duas camadas de lista | [Superfície D3D12.X](/nativo/arquitetura/superficie) |
| Tabela `SetDescriptorHeaps 0x100→0x104`, `DrawInstanced 0x200→0x202` | Mistura **offset em bytes** com **índice de slot**: `0x100→0x104` é meio slot em x64 (slot = 8 bytes). Os valores não descrevem nenhum layout real | Aritmética: +4 slots = +`0x20` bytes |
| Fazer *hook* de `D3D12CreateCommandList` em `d3d12.dll` | Essa exportação **não existe**: `CreateCommandList` é método de `ID3D12Device`. E o jogo nem usa `d3d12.dll`: cria o aparelho por `D3D12XboxCreateDevice`, exportado de `d3d12_xs.dll` | [Superfície D3D12.X](/nativo/arquitetura/superficie); `d3d12x.rs` |
| Uma classe C++ `WrappedCommandList : ID3D12GraphicsCommandList` corrige o deslocamento | Compilada com headers de PC, a classe tem **layout de PC**: o jogo chama pelo slot do console e cai no método errado do mesmo jeito. A correção é uma vtable **montada à mão na ordem do console**, cujo slot *n* chama o método certo do PC | [As quatro camadas](/arquitetura/camadas#camada-2-correcao-de-vtable) |
| A ABI é a mesma, basta mudar o slot | Vários métodos do D3D12.X usam `sret` (retorno por ponteiro) com `RCX`/`RDX` trocados em relação ao PC. Corrigir só o slot ainda corrompe o objeto | [Superfície D3D12.X](/nativo/arquitetura/superficie) ("Bugs de ABI") |

## Memória

| O estudo dizia | O que vale | Prova |
|---|---|---|
| CPU em `0x9e1dac0`, GPU em `0x9e1dad0` | **Trocados.** `0x9e1dad0` é a janela **CPU** (pool `0x4`); `0x9e1dac0` é a **reserva de endereços da placa** (pool `0x801`). E os dois estão a 16 bytes um do outro: são endereços no código/dados do executável que *referem* as janelas, não o começo de dois buffers | [Modelo de memória](/nativo/arquitetura/memoria) |
| Áreas C, D e E = matrizes, luz e material | Sem prova. O medido: áreas de 32 bits A–E somam 185 MiB; A+B (~11 MiB) são descritores; **C (`0x8404`, ~27 MiB)** são constantes, vértices e argumentos indiretos | [Modelo de memória](/nativo/arquitetura/memoria) |
| `VirtualAlloc` para a CPU + um buffer de upload para a GPU "é" memória unificada | São **duas memórias diferentes**: o que a CPU escreve no `VirtualAlloc` nunca chega à GPU. O ponteiro da CPU tem de ser o do `Map()` do mesmo recurso | Documentação do D3D12 |
| Sincronizar com `ResourceBarrier` | Recurso em heap `UPLOAD` fica sempre em `GENERIC_READ` e **não aceita transição**. A sincronia é por **cerca** (`ID3D12Fence`): a CPU só reescreve uma fatia depois que a GPU terminou de ler. O jogo já faz isso: no máximo 2 quadros em voo | [Modelo de memória](/nativo/arquitetura/memoria) ("Regra dos 2 quadros") |
| Heaps exigem alinhamento de 64 KB | 64 KiB é o alinhamento **padrão** de recurso/heap; constant buffer é 256 bytes; MSAA, 4 MiB. Buffers pequenos podem ser sub-alocados dentro de um recurso maior | Documentação do D3D12 |

## DLLs

| O estudo dizia | O que vale |
|---|---|
| Interceptar `xboxlive_auth.dll`, `xbl_config.dll` | Não são DLLs do GDK. E o projeto **não** emula autenticação online: a rede fica desligada ([Mapa de DLLs](/arquitetura/dlls#rede-desligada)) |
| Interceptar `XboxMemoryManager.dll`, `XboxHardwareAbstraction.dll`, `XboxSystemInfo.dll` | Nomes que não aparecem nos imports do jogo nem no GDK público. A memória vem de `XMemVirtualAlloc` (`xmem`), a informação de sistema de `XSystem*` via `QueryApiImpl` (`xsystem`) |
| `stornvme.dll` como "simulação de NVMe" | `stornvme` é o driver de armazenamento NVMe do Windows (`.sys`), não uma DLL que um jogo carrega |
| A camada é um conjunto de proxy DLLs ao lado do `.exe` | O GambiarraLauncher é um **carregador**: lê o PE (`gambiarra-pe`), resolve cada import para uma exportação HLE (`gambiarra-hle`) e nunca grava no executável. Proxy DLL é uma forma de estudar a técnica, não é como o motor funciona |

## Verificação

| O estudo dizia | O que vale |
|---|---|
| `ValidateExecutableHash` com `GetFileSize` e `return true` no fim | `GetFileSize` sem o segundo argumento só lê 32 bits (falha acima de 4 GiB), o arquivo inteiro vai para a RAM e a função **sempre** devolvia `true`. A versão em [Verificação](/arquitetura/verificacao) usa BCrypt, lê em blocos e compara de verdade |
| Cheat Engine para "buscar" `0x9e1dac0` | Esses valores são endereços relativos ao executável (base `0x140000000`), não valores para buscar. Some-se a base real do módulo (ASLR) e leia-se o ponteiro guardado ali |

## Procedência desta página

Só headers públicos do Xbox-GDK (MIT), documentação pública da Microsoft, o nosso mapeamento e o código aberto do GambiarraLauncher. Nenhum material de console sob contrato.
