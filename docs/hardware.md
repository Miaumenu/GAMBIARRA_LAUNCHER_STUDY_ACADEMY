---
title: Hardware
---

# Hardware

## Máquinas testadas

| Máquina | GPU | CPU / RAM | Sistema | Motor usado |
|---|---|---|---|---|
| Referência AMD | Radeon RX 550, 2.027 MiB dedicados (Polaris / GCN 4), driver 31.0.12029.10015 (30/11/2022) | Ryzen 7 3700X / 24.488 MiB | Windows 10 Pro N 22H2, build 19045.6466 | GambiarraLauncher |
| Referência NVIDIA | RTX 3060 Ti, 8 GB, driver 32.0.16.1088 | i5-12600K / 15,7 GB | Windows 11 Pro 26300 | Motor de referência (AconteseNvidia 0.2.4) |

Auditoria AMD de 29/11/2026: wave lanes 64, shader model máximo 6.5 e mesh shader tier 0. O teste prático confirmou inicialização D3D12 e navegação até os termos, mas não chegou ao primeiro frame de mundo com 500 draws. Os ~30 FPS observados são dos menus e **não** constituem benchmark de gameplay. Consulte o [relatório RX 550](/placas/rx-550).

Detalhes: [Métodos](/estudos/metodos#_2-1-maquina-de-referencia-via-amd) e [Tracker RTX](/estudos/tracker-rtx).

## O que cada placa tem e o que falta

| Recurso que o título usa | RTX (Turing ou mais nova) | Radeon RX 550 |
|---|---|---|
| Mesh shaders | <i class="i i-ok"></i> | <i class="i i-nao"></i> (emulados via compute, [R-003](/funciona/r-003-emulacao-mesh)) |
| Tamanho de onda | só 32 | só 64 |
| Rasterização conservadora | <i class="i i-ok"></i> | <i class="i i-nao"></i> |
| `SV_Barycentrics` | <i class="i i-ok"></i> | <i class="i i-nao"></i> |
| Shader Model 6.6 | <i class="i i-ok"></i> | com Agility SDK ([R-001](/funciona/r-001-agility-sdk)) |
| Resizable BAR | em geral <i class="i i-ok"></i> | <i class="i i-nao"></i> |
| VRAM | 8 GB (3060 Ti) | 2 GB |

## Metas por faixa (proposta)

| Faixa | Exemplos | Meta |
|---|---|---|
| F0: sem mesh shaders, até 2 GB | RX 550 | Chegar ao gameplay com imagem certa e estável |
| F1: mesh shaders, 6–8 GB | RTX 3060 Ti, RX 6600 | 30 fps reais em 720p interno, com FSR |
| F2: 12 GB ou mais | RTX 4070, RX 7800 | 30 fps reais em 1080p |

Frame generation conta como "fps exibido" e só vale quando o fps real já passar de 20–25.

## Matriz: receita × placa

Montada sozinha a partir dos relatórios. Cada placa tem a sua página em [Placas](/placas/).

<Matriz />
