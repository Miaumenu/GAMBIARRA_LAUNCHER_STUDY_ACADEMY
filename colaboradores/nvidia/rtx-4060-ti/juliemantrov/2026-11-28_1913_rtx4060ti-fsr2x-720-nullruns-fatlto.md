---
data: 2026-11-28
hora: "19:13"
nome: rtx4060ti-fsr2x-720-nullruns-fatlto
autor: juliemantrov
plataforma: nvidia
hardware: NVIDIA GeForce RTX 4060 Ti (16380 MiB), 11th Gen Intel(R) Core(TM) i9-11980HK @ 2.60GHz, 23.8 GB RAM, Microsoft Windows 11 Pro (Build 26300), driver 610.88.0
fork: VIctory-NVIDIA, commit 923e38c + PRs #1442/#1497/#1487/#1509/#1513 + 7e24c58 + 4391e73 + lto=fat
versao: release (Streamline 2.14.16)
estado: funcionou-1-maquina
fps_real: 10.1
fps_exibido: 20.2
---

# Teste NVIDIA RTX_4060-TI - DLSS performance + Frame Gen fsr (2x)

**Fork usado:** VIctory-NVIDIA, commit 923e38c + PRs #1442/#1497/#1487/#1509/#1513 + 7e24c58 + 4391e73 + lto=fat

## Hardware e ambiente

| Componente | Especificacao |
|---|---|
| GPU / VRAM | NVIDIA GeForce RTX 4060 Ti (16380 MiB) |
| Driver NVIDIA | 610.88.0 |
| Processador (CPU) | 11th Gen Intel(R) Core(TM) i9-11980HK @ 2.60GHz |
| Memoria RAM | 23.8 GB |
| Sistema | Microsoft Windows 11 Pro (Build 26300) |
| Streamline SDK | 2.14.16 |

## O que eu quis testar

Estabilidade, desempenho, uso de GPU/CPU e FPS na `NVIDIA GeForce RTX 4060 Ti` com perfil `series-x` (`build=release`), resolucao `720`, DLSS `performance`, Frame Generation `fsr` (2x) e Reflex `boost`.

## O que mudei

Configuracao pelo menu do launcher:

```text
VICTORY_MENU_CONSOLE=series-x
VICTORY_MENU_RES=720
VICTORY_MENU_DLSS=performance
VICTORY_MENU_FG_TYPE=fsr
VICTORY_MENU_FRAMEGEN=2
VICTORY_REFLEX=boost
VICTORY_HDR=0
VICTORY_MENU_FPS=1000
```

## Como reproduzir

1. Executar o launcher no perfil `series-x` com resolucao `720`, DLSS `performance`, Frame Gen `fsr` (2x) e Reflex `boost`.
2. Manter a sessao em execucao durante o carregamento e cena de teste (`174.1 s`).
3. Fechar normalmente pela janela do titulo.

## Resultado

- **Estabilidade:** Estavel - encerramento normal (sem crash)
- **Duracao medida:** 174.1 s (`3208` presents totais, `957` upscalings por DLSS, `1868` quadros exibidos via Frame Generation)
- **Pipeline library:** `n/d`
- **Avisos/Erros (WARN/ERROR):** 103 ocorrencia(s)

| Metrica | Min | Mediana | Media | p90 | Max | Amostras |
|---|---:|---:|---:|---:|---:|---:|
| FPS base (trecho FG off / menu) | 41.8 | 45.8 | 44.8 | 45.8 | 46 | 4 s |
| Presents/s base (trecho FG on) | 0.1 | 10.1 | 8.5 | 10.7 | 10.7 | 11 s |
| FPS exibido com FG 2x | 0.2 | 20.2 | 17 | 21.4 | 21.4 | 11 s |
| Uso estimado da GPU (%) | 0% | 80% | 61.1% | 94% | 98% | 152 s |
| GPU ociosa por quadro (ms) | 1.6 | 17.8 | 24.3 | 33 | 720.9 | 152 s |
| Preparo de envio na CPU (ms/quadro) | 0.4 | 73.8 | 66.9 | 117.9 | 548 | 152 s |

Nivel de evidencia: Medido.

## Como conferir (avisos agrupados do teste)

- **29x** `WARN victory_gpu::device: a pipeline creation method that is not implemented: the title goes without this pipeline`
- **24x** `WARN victory_gpu::draw: a texture picked by index changed after its upload with nothing to tell of it: uploaded again first_level=0 blocks_shown_elsewhere=9`
- **16x** `WARN victory_gpu::draw: a texture picked by index changed after its upload with nothing to tell of it: uploaded again first_level=0 blocks_shown_elsewhere=34`
- **9x** `WARN victory_gpu::pipeline: shader does not translate; its pipelines' draws are dropped stage="compute"`
- **3x** `WARN victory_gpu::draw: a texture picked by index changed after its upload with nothing to tell of it: uploaded again first_level=0 blocks_shown_elsewhere=127`

## Como desfazer

Restaurar as opcoes pelo menu do launcher ou limpar `victory-settings.txt`.

## Como isto ajuda outros

- **Quem ganha:** Usuarios NVIDIA mirando menor tempo de sincronizacao de descritores nulos e estabilidade no FSR 2x.
- **O que da para repetir:** Build com lto=fat, target-cpu=native, VICTORY_SYNC_CAP/WORDS/JOIN (7e24c58) e VICTORY_SYNC_NULL_RUNS (4391e73).
- **O que muda no projeto:** Reduz making de descritores nulos para ~10.6-11.1 ms e entrega mediana de 20.2 FPS (pico 21.4 FPS) sem warnings de presentCommon.
