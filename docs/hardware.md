---
title: Hardware
---

# Hardware

## Máquinas testadas

| Máquina | GPU | CPU / RAM | Sistema | Motor usado |
|---|---|---|---|---|
| Referência AMD | Radeon RX 550, 2 GB (Polaris / GCN 4), driver 31.0.12029.10015 | Ryzen 7 3700X / ~24 GB | Windows 10 19045 | GambiarraLauncher |
| Referência NVIDIA | RTX 3060 Ti, 8 GB, driver 32.0.16.1088 | i5-12600K / 15,7 GB | Windows 11 Pro 26300 | Motor de referência (AconteseNvidia 0.2.4) |

Detalhes: [Métodos](/estudos/metodos#_2-1-maquina-de-referencia-via-amd) e [Tracker RTX](/estudos/tracker-rtx).

## O que cada placa tem e o que falta

| Recurso que o título usa | RTX (Turing ou mais nova) | Radeon RX 550 |
|---|---|---|
| Mesh shaders | ✅ | ❌ (emulados via compute, [R-003](/funciona/r-003-emulacao-mesh)) |
| Tamanho de onda | só 32 | só 64 |
| Rasterização conservadora | ✅ | ❌ |
| `SV_Barycentrics` | ✅ | ❌ |
| Shader Model 6.6 | ✅ | com Agility SDK ([R-001](/funciona/r-001-agility-sdk)) |
| Resizable BAR | em geral ✅ | ❌ |
| VRAM | 8 GB (3060 Ti) | 2 GB |

## Metas por faixa (proposta)

| Faixa | Exemplos | Meta |
|---|---|---|
| F0: sem mesh shaders, até 2 GB | RX 550 | Chegar ao gameplay com imagem certa e estável |
| F1: mesh shaders, 6–8 GB | RTX 3060 Ti, RX 6600 | 30 fps reais em 720p interno, com FSR |
| F2: 12 GB ou mais | RTX 4070, RX 7800 | 30 fps reais em 1080p |

Frame generation conta como "fps exibido" e só vale quando o fps real já passar de 20–25.

## Matriz: receita × hardware

| Receita | RX 550 | RTX 3060 Ti | Intel | Mac |
|---|---|---|---|---|
| [R-001 Agility SDK](/funciona/r-001-agility-sdk) | ✅ | — | — | — |
| [R-002 DLLs reais](/funciona/r-002-dlls-reais) | ✅ | — | — | — |
| [R-003 Emulação de mesh](/funciona/r-003-emulacao-mesh) | ✅ | não se aplica (tem mesh shaders) | — | — |
| [R-004 Resolução interna](/funciona/r-004-resolucao-interna) | ✅ | — | — | — |
| [R-005 Perfil low](/funciona/r-005-perfil-low) | ✅ | — | — | — |
| [R-006 Light probe](/funciona/r-006-light-probe) | ✅ | — | — | — |

"—" quer dizer que ainda ninguém testou com o GambiarraLauncher nesse hardware. A RTX 3060 Ti foi medida só com o motor de referência.
