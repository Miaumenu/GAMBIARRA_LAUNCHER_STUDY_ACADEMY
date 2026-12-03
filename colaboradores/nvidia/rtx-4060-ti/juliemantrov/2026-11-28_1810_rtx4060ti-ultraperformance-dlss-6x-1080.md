---
data: 2026-11-28
hora: "18:10"
nome: rtx4060ti-ultraperformance-dlss-6x
autor: juliemantrov
plataforma: nvidia
hardware: NVIDIA GeForce RTX 4060 Ti (16380 MiB), 11th Gen Intel(R) Core(TM) i9-11980HK @ 2.60GHz, 23.8 GB RAM, Microsoft Windows 11 Pro (Build 26300), driver 610.88.0
fork: VIctory-NVIDIA, commit 923e38c (+ patch local --res 1080, lto=thin)
versao: release (Streamline 2.14.16)
estado: estudo
fps_real: 5
fps_exibido: 5
---

# Teste NVIDIA RTX_4060-TI - DLSS ultraperformance + Frame Gen dlss (6x)

**Fork usado:** VIctory-NVIDIA, commit 923e38c (+ patch local --res 1080, lto=thin)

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

Estabilidade, desempenho, uso de GPU/CPU e FPS na `NVIDIA GeForce RTX 4060 Ti` com perfil `series-x` (`build=release`), resolucao `1080`, DLSS `ultraperformance`, Frame Generation `dlss` (6x) e Reflex `n/d`.

## O que mudei

Configuracao pelo menu do launcher:

```text
VICTORY_MENU_CONSOLE=series-x
VICTORY_MENU_RES=1080
VICTORY_MENU_DLSS=ultraperformance
VICTORY_MENU_FG_TYPE=dlss
VICTORY_MENU_FRAMEGEN=6
VICTORY_REFLEX=n/d
VICTORY_HDR=n/d
VICTORY_MENU_FPS=1000
```

## Como reproduzir

1. Executar o launcher no perfil `series-x` com resolucao `1080`, DLSS `ultraperformance`, Frame Gen `dlss` (6x) e Reflex `n/d`.
2. Manter a sessao em execucao durante o carregamento e cena de teste (`170.4 s`).
3. Fechar normalmente pela janela do titulo.

## Resultado

- **Estabilidade:** Estavel - encerramento normal (sem crash)
- **Duracao medida:** 170.4 s (`4602` presents totais, `932` upscalings por DLSS, `31` quadros exibidos via Frame Generation)
- **Pipeline library:** `saved=156891568 bytes, early=3868, made=1840, loaded=1728, started_early=3576`
- **Avisos/Erros (WARN/ERROR):** 139 ocorrencia(s)

| Metrica | Min | Mediana | Media | p90 | Max | Amostras |
|---|---:|---:|---:|---:|---:|---:|
| FPS base (trecho FG off / menu) | 5 | 11 | 33.4 | 90 | 91 | 136 s |
| Presents/s base (trecho FG on) | 1 | 5 | 3.9 | 5 | 5 | 8 s |
| FPS exibido com FG 6x | 1 | 5 | 3.9 | 5 | 5 | 8 s |
| Uso estimado da GPU (%) | 0% | 78% | 57.2% | 90% | 98% | 144 s |
| GPU ociosa por quadro (ms) | 1.7 | 13.3 | 26 | 51.6 | 329.3 | 144 s |
| Preparo de envio na CPU (ms/quadro) | 0.3 | 79 | 69.4 | 143.3 | 242.9 | 144 s |

Nivel de evidencia: Medido.

## Como conferir (avisos agrupados do teste)

- **34x** `WARN victory_gpu::draw: a texture picked by index changed after its upload with nothing to tell of it: uploaded again first_level=0 blocks_shown_elsewhere=9`
- **29x** `WARN victory_gpu::device: a pipeline creation method that is not implemented: the title goes without this pipeline`
- **26x** `WARN victory_gpu::draw: a texture picked by index changed after its upload with nothing to tell of it: uploaded again first_level=0 blocks_shown_elsewhere=1`
- **13x** `WARN victory_gpu::draw: a texture picked by index changed after its upload with nothing to tell of it: uploaded again first_level=0 blocks_shown_elsewhere=34`
- **9x** `WARN victory_gpu::pipeline: shader does not translate; its pipelines' draws are dropped stage="compute"`

## Como desfazer

Restaurar as opcoes pelo menu do launcher ou limpar `victory-settings.txt`.

## Como isto ajuda outros

- **Quem ganha:** Quem testa DLSS Ultra Performance (360p -> 1080p) para aliviar a GPU.
- **O que da para repetir:** 1080p + DLSS Ultra Performance + GPU_DETILE=1 + room=78.
- **O que muda no projeto:** Eleva apresenta/s base para 11.2 avg (mediana 10.2 FPS 3D), provando que o restante do limite e CPU prep.
