---
title: "Mapa de DLLs"
description: "Quais DLLs do sistema interceptar, por camada e por prioridade, e a estratégia de cada uma."
---

# Mapa de DLLs para interceptação

A camada é um conjunto de **proxy DLLs**: cada uma tem o nome de uma DLL do sistema, fica no lugar dela, repassa o que não muda e intercepta só o que importa. Esta é a ordem em que faz sentido atacar, da porta que trava tudo até o acabamento.

## Por camada e prioridade

| Prioridade | DLL | Para quê | Estratégia |
|---|---|---|---|
| **1** | `xgameruntime.dll` | Sessão e usuário | Responder com um [perfil local fictício](/arquitetura/camadas#camada-1-proxy-dll); repassar o resto |
| **2** | `GameInput.dll` | Entrada | Associar um ID de dispositivo ao usuário local; traduzir teclado e controle ([Camada 4](/arquitetura/camadas#camada-4-traducao-de-entrada)) |
| 2 | `xinput1_4.dll` / `xinput1_3.dll` | Controle (API antiga) | Encaminhar para o caminho de entrada; manter compatibilidade |
| **3** | `d3d12.dll` | Gráficos (núcleo) | Corrigir o deslocamento de VTable ([Camada 2](/arquitetura/camadas#camada-2-correcao-de-vtable)) |
| 3 | `dxgi.dll` | Swap chain, monitor, modo de vídeo | Ajustar a criação da swap chain; resolução e taxa |
| 3 | `d3dcompiler_47.dll` | Compilar shaders HLSL | Compilar em runtime; guardar o resultado em cache |
| 3 | `dxcore.dll` | Recursos avançados (Agility SDK) | Checar as capacidades da GPU; desligar o que ela não tem |
| **4** | gerenciador de memória | RAM e VRAM | Emular a memória unificada ([Camada 3](/arquitetura/camadas#camada-3-memoria-unificada)) |
| **5** | `DirectStorage.dll` | Streaming de disco | Usar o DirectStorage do Windows; alternativa com I/O assíncrono comum |

## Rede: desligada

O estudo é de um jogo **offline, de um jogador só**. A camada **desliga a rede** (como a via [Native](/nativo/) também faz) e usa um **perfil local**, sem conta online. Não há — e não deve haver — simulação de login, token de sessão nem nada que contorne serviço online ou proteção de multiplayer. Conquistas e saves, se um dia entrarem, ficam **locais** (ver [extensões futuras](/arquitetura/roteiro#extensoes-futuras-offline)).

## Procedência

As exportações a interceptar vêm dos **headers públicos do Xbox-GDK** (MIT) e de `dumpbin /exports` nas DLLs do sistema, cruzadas com as chamadas do jogo no [Ghidra](/nativo/mapeado). Nenhum material de console sob contrato entra no projeto.
