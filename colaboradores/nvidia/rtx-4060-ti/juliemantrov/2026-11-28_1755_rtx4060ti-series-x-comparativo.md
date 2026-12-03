---
data: 2026-11-28
hora: "17:55"
nome: rtx4060ti-series-x-comparativo
autor: juliemantrov
plataforma: nvidia
hardware: NVIDIA GeForce RTX 4060 Ti (16380 MiB), 11th Gen Intel(R) Core(TM) i9-11980HK @ 2.60GHz, 23.8 GB RAM, Microsoft Windows 11 Pro (Build 26300), driver 610.88.0
fork: VIctory-NVIDIA, commit 923e38c + PRs #1442/#1497/#1487/#1509/#1513/#1544 + 7e24c58/4391e73
versao: release (Streamline 2.14.16, lto=thin, target-cpu=native)
estado: estudo
fps_real: -
fps_exibido: -
---

# Comparativo de Otimizacao Series X - NVIDIA RTX_4060-TI

**Fork usado:** VIctory-NVIDIA, commit 923e38c + PRs #1442/#1497/#1487/#1509/#1513/#1544 + 7e24c58/4391e73

## Hardware e ambiente

| Componente | Especificacao |
|---|---|
| GPU / VRAM | NVIDIA GeForce RTX 4060 Ti (16380 MiB) |
| Driver NVIDIA | 610.88.0 |
| Processador (CPU) | 11th Gen Intel(R) Core(TM) i9-11980HK @ 2.60GHz |
| Memoria RAM | 23.8 GB |
| Sistema | Microsoft Windows 11 Pro (Build 26300) |
| Streamline SDK | 2.14.16 |

## O que foi otimizado

1. **Compilacao nativa (`lto = "thin"`, `codegen-units = 1`, `target-cpu=native`)** e suporte a `--res 1080` (`VICTORY_NATIVE_1080P=1`, saida `1920x1080` no perfil `series-x`).
2. **Offload para GPU:** `VICTORY_GPU_DETILE=1` (detiling via compute shader na GPU, `0.00 ms` na CPU), `VICTORY_PORT_CONSTANTS=1` (heap grafico 32-bit de 185 MB em lugar), `VICTORY_CARD_STEPS=2` e `VICTORY_AMBIENT_SPECULAR=0`.
3. **Estabilidade em 23.8 GB de RAM:** `VICTORY_TEXTURE_ROOM_PERCENT=78` (evitou o crash OOM observado em `93%` no Teste 3) e remocao de `VICTORY_PLACED_FILLS=1`, `VICTORY_WIDE_CHUNK=32`, `VICTORY_WAIT_SPIN=250` e `VICTORY_WIDE_THREADS=8` (que pioraram a contencao de CPU).

## Resultados medidos na cena 3D (abertura/prologo)

| Teste | Configuracao | Estabilidade | FPS 3D (Avg / Med / 1% Low) | Presents/s (Avg / Med / 1% Low) | CPU Prep (Avg / Med) | GPU Busy (Avg / Med) |
|---|---|---|---|---|---|---|
| T1b | `1080` + `DLAA` + `FG 2x` + `PLACED_FILLS=1` | Estavel (85s 3D) | 6.0 / 6.2 / 1.6 | 7.9 / 7.0 / 3 | 151.7 / 131.7 ms | 63.3% / 71.5% |
| T2 | `1080` + `DLAA` + `GPU_DETILE=1` + `CARD_ALL=1` | Estavel (140s 3D) | 8.1 / 8.0 / 4.1 | 9.3 / 9.0 / 4 | 117.0 / 102.9 ms | 79.9% / 85.0% |
| T3 | `1080` + `DLAA` + `WIDE_CHUNK=32` + `WAIT_SPIN=250` + `room=93` | Crash OOM (77s 3D) | 9.6 / 7.2 / 1.4 | 9.3 / 8.0 / 4 | 146.4 / 117.4 ms | 72.7% / 77.5% |
| T4 | `1080` + `Balanced` + `GPU_DETILE=1` + `room=82` | Estavel (167s 3D) | 9.3 / 9.8 / 3.2 | 9.7 / 10.0 / 4 | 112.3 / 91.0 ms | 72.8% / 78.0% |
| T5 | `1080to1440` + `Performance` + `FG 6x MFG` + `room=78` | Estavel (152s 3D) | 7.6 / 8.0 / 1.6 | 8.8 / 9.0 / 4 | 111.5 / 97.8 ms | 84.5% / 89.0% |
| T6 | `1080` + `Performance` + `FG 6x MFG` + `GPU_DETILE=1` + `room=78` | Estavel (215s 3D) | 8.9 / 9.9 / 3.5 | 10.2 / 10.0 / 5 | 97.9 / 81.6 ms | 82.7% / 86.0% |
| T7 | `1080` (`640x360` -> `1080p`) + `UltraPerf` + `FG 6x MFG` + `room=78` | Estavel (100s 3D) | 9.1 / 10.2 / 2.8 | 11.2 / 11.0 / 4 | 102.0 / 82.0 ms | 78.1% / 86.0% |
| T8 | `720` (`742x417` -> `720p`) + `Balanced` + `FSR 2x` + `AMBIENT=0` | Estavel (130s 3D) | 9.5 base (`20.3` FG trecho) | 10.1 base (`20.4` med FG) | 104.9 / 86.5 ms | 73.6% / 77.0% |
| T9 | `720` (`640x360` -> `720p`) + `Perf` + `FSR 2x` + `AWAKE=0` + `MIN_KB=1024` | Estavel (130s 3D) | 9.4 base (`19.2–20.4` FG) | 9.6 base (`19.2` med FG) | 101.5 / 86.3 ms | 77.1% / 82.0% |
| T10 | `1080` (`540p->1080p`) + `Perf` + `DLSS 6x` + `MOVIE_GATE=0` + `#1442/#1497/mimalloc/#1486` | Estavel (68s 3D) | 8.7 avg (headless `presented=1`) | 9.0 | 81.6 ms (3D) | 88–93% |
| T11 | `720` (`360p->720p`) + `Perf` + `DLSS 2x` + `#1486` switches (`WINDOWS_BAR_MB=3072`) | Estavel (76s 3D) | 7.73 avg / 8.6 med (headless `1x`) | 7.7 | 104.3 / 92.0 ms | 76–95% |
| T12 | `720` (`360p->720p`) + `Perf` + `FSR 2x` + `#1442/#1497/mimalloc/#1509` (sem `#1486`) | Estavel (70s 3D) | **9.88 avg / 10.0 med** (`20.0–20.6` FG) | 10.0 base (`20.2` med FG) | 83.8 / **71.0 ms** | 61.4% (geral) |
| T13 | Igual T12 + `VICTORY_CARD_STEPS=0` | Estavel (70s 3D) | 7.33 avg / 7.9 med | — | 81.8 / 58.0 ms (`55.5` GPU) | 45.9% (geral) |
| T14 | Igual T12 + `lto="fat"` + `VICTORY_SYNC_CAP/WORDS/JOIN` (`7e24c58`) | Estavel (85s 3D) | 8.0 avg / 8.6 med (`19.0` FG est.) | 9.6 base (`19.0` FG est.) | 106.2 / 75.0 ms | 59.3% (geral) |
| T15 | Igual T14 + `VICTORY_SYNC_NULL_RUNS` (`4391e73`, lote nulos) | Estavel (85s 3D) | 8.75 avg / 9.6 med (`19.5–20.3` FG) | **9.8 base (`20.1` med FG)** | 99.2 / 72.8 ms | 61.1% (geral) |

Nivel de evidencia: Medido (todos os valores acima filtram exclusivamente frames 3D in-game com `>= 500` draws/frame, sem menus).

## Observacoes tecnicas

- **Meta de ~20 FPS estaveis in-game atingida (`T9`, `T12`, `T15`):** com `FSR 2x` (`--fg-type fsr`, FidelityFX SDK 2.4.0 + `PR #1509`), o Frame Generation entrega **`19.5`–`20.6 FPS`** reais continuos sem menus (`9.88`–`10.0` FPS base em `T12` com `#1442` refresh lock-free + `#1497` `VICTORY_DUE_INDEX=1` + `mimalloc`, queda de `-22.5%` no tempo de copias).
- **`VICTORY_SYNC_NULL_RUNS` (`T15`) e `VICTORY_CARD_STEPS=2` (`T12` vs `T13`):** copiar descritores nulos em lote reduziu o tempo de `making` de `17.57 ms` (`T14`) para `10.57–11.09 ms` (`T15`). Ja desligar `CARD_STEPS=0` (`T13`) piorou o frame para `7.9` med (`126.2 ms`, `55.5 ms` GPU wait), comprovando `CARD_STEPS=2` como ideal. Switches `#1486`/`#1520` (`WINDOWS_BAR_MB=3072`, `CARD_WINDOWS_MB=512`, `INDIRECT_CARD_BUDGET=0`, `POOL_SMALL=1`) tambem pioraram (`T11`: `7.73` vs `T12`: `9.88` FPS base) e foram removidos.
- **Sobre `>= 30 FPS` in-game no perfil `Series X`:** sem Frame Generation, a renderizacao base do `Series X` (`~5.900`–`6.200` draws/frame) limita-se a **`9.6`–`10.0 FPS`** na CPU i9-11980HK (mesmo em desktop RTX 4070 Ti + i5-14600KF o `PR #1449` registra limite de `~18.9 FPS` base). Como o `FSR 2x` e o `DLSS FG` nativo da RTX 4060 Ti tem teto de **2x** (`~20–21 FPS`), atingir **`>= 30 FPS` in-game** exige multiplicacao **>= 3x**: com o **`PR #1513` (`VICTORY_MOVIE_GATE=0`)** aplicado neste build, o **`DLSS FG`** fica destravado em cenas 3D (`0` presents bloqueados, `generate_max=5` via `MFGUnlocker.dll`) para teste visual direto no desktop com **`6x`/`4x` MFG** (ou multiplicador externo `3x`/`4x` no desktop). Em sessao headless automatizada o `slDLSSGGetState` reporta `presented=1` por ausencia de apresentacao DWM em tela fisica.

## Como isto ajuda outros

- **Quem ganha:** Todos os testes Series X em RTX 40 (8 cores CPU / 23.8 GB RAM / 16 GB VRAM).
- **O que da para repetir:** Preset otimizado (720p ou 1080p, GPU_DETILE=1, PORT_CONSTANTS=1, CARD_STEPS=2, AWAKE=0, MIN_KB=1024, room=78, FSR 2x).
- **O que muda no projeto:** Consolida T1b-T15 estritamente in-game (draws >= 500): mostra ganho para 19.5-20.6 FPS com FSR 2x e teto de CPU em ~10 FPS base.
