---
title: "Mapa de DLLs"
description: "Quais DLLs do sistema interceptar, por camada e por prioridade, e a estratégia de cada uma."
---

# Mapa de DLLs para interceptação

A camada é um conjunto de **proxy DLLs**: cada uma tem o nome de uma DLL do sistema, fica no lugar dela, repassa o que não muda e intercepta só o que importa. Esta é a ordem em que faz sentido atacar, da porta que trava tudo até o acabamento.

## Por camada e prioridade

| Prioridade | DLL | Para quê | Estratégia |
|---|---|---|---|
| **1** | `xgameruntime.dll` | Sessão e usuário | Responder com um [usuário local offline](/arquitetura/camadas#camada-1-identidade-runtime) via `QueryApiImpl`; áreas desconhecidas falham a consulta |
| **2** | `GameInput.dll` | Entrada | Associar um ID de dispositivo ao usuário local; traduzir teclado e controle ([Camada 4](/arquitetura/camadas#camada-4-traducao-de-entrada)) |
| 2 | `xinput1_4.dll` / `xinput1_3.dll` | Controle (API antiga) | Encaminhar para o caminho de entrada; manter compatibilidade |
| **3** | `d3d12_xs.dll` | Gráficos (núcleo): `D3D12XboxCreateDevice`, `D3D12ConfigureVirtualMemoryX` | Objetos com vtable na ordem do console ([Camada 2](/arquitetura/camadas#camada-2-correcao-de-vtable)). O jogo **não** usa `d3d12.dll` |
| 3 | `dxgi.dll` | Swap chain, monitor, modo de vídeo | Ajustar a criação da swap chain; resolução e taxa |
| 3 | `d3dcompiler_47.dll` | Compilar shaders HLSL | Compilar em runtime; guardar o resultado em cache |
| 3 | `dxcore.dll` | Recursos avançados (Agility SDK) | Checar as capacidades da GPU; desligar o que ela não tem |
| **4** | `XMemVirtualAlloc` e família (`xmem`) | RAM e VRAM | Classificar cada pool pelos bits de proteção e emular a memória unificada ([Camada 3](/arquitetura/camadas#camada-3-memoria-unificada)) |
| **5** | `DirectStorage.dll` | Streaming de disco | Usar o DirectStorage do Windows; alternativa com I/O assíncrono comum |

## DLLs que vêm com o jogo

Além das do sistema, o título traz DLLs próprias (ver [Identidade e imports](/nativo/arquitetura/identidade)). Elas são código do jogo: o motor carrega e liga os imports delas, não as substitui.

| DLL | O que é | Ponto de atenção |
|---|---|---|
| `libHttpClient.GDK.dll` | Cliente HTTP do GDK | Rede desligada: as chamadas falham como offline |
| `Bink2Scarlett.dll` | Vídeo (Bink 2) | Usa a memória e as filas do console |
| `XboxBvhBuilder.dll` | Construção de BVH para ray tracing | Exige endereços de GPU `< 2^40` ([Ray tracing](/nativo/arquitetura/raytracing)) |
| `amd_fidelityfx_loader_xbox.dll` | Carregador do FidelityFX | O upscaler é carregado à parte, por `LoadLibrary` |

## Onde cada DLL vive no motor

O GambiarraLauncher não coloca DLLs-proxy ao lado do jogo: é um **carregador**. `gambiarra-pe` lê o executável, `gambiarra-loader` resolve cada import e cada `LoadLibrary`, e `gambiarra-hle` responde com as exportações dele. Módulo por DLL:

| DLL do console | Módulo em `gambiarra-hle/src/modules/` |
|---|---|
| `xgameruntime.dll` | `xgameruntime.rs` + uma área por arquivo: `xuser`, `xasync`, `xsystem`, `xgame`, `xgamesave`, `xpackage`, `xstore`, `xgameui`, `xnetworking`, `storage`, `display`, `speech` |
| `GameInput.dll` | `gameinput.rs` |
| `d3d12_xs.dll` | `d3d12x.rs` (os objetos ficam em `gambiarra-gpu`) |
| Memória (`XMem*`) | `xmem.rs` |
| DirectStorage | `dstorage.rs` |
| Kernel, arquivos, áudio | `kernel.rs`, `files.rs`, `audio.rs` |

## DLLs citadas no estudo original que não entram

`xboxlive_auth.dll`, `xbl_config.dll`, `XboxMemoryManager.dll`, `XboxHardwareAbstraction.dll` e `XboxSystemInfo.dll` não aparecem nos imports do jogo nem no GDK público. `stornvme` é o driver NVMe do próprio Windows. Detalhes em [Correções](/arquitetura/correcoes#dlls).

## Rede: desligada

O estudo é de um jogo **offline, de um jogador só**. A camada **desliga a rede** (como a via [Native](/nativo/) também faz) e usa um **perfil local**, sem conta online. Não há — e não deve haver — simulação de login, token de sessão nem nada que contorne serviço online ou proteção de multiplayer. Conquistas e saves, se um dia entrarem, ficam **locais** (ver [extensões futuras](/arquitetura/roteiro#extensoes-futuras-offline)).

## Procedência

As exportações a interceptar vêm dos **headers públicos do Xbox-GDK** (MIT) e de `dumpbin /exports` nas DLLs do sistema, cruzadas com as chamadas do jogo no [Ghidra](/nativo/mapeado). Nenhum material de console sob contrato entra no projeto.
