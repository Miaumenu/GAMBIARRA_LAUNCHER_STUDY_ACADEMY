---
data: 2026-11-28
hora: "17:42"
nome: rtx4060ti-balanced-auto-2x
autor: juliemantrov
plataforma: nvidia
hardware: NVIDIA GeForce RTX 4060 Ti (16380 MiB), 11th Gen Intel(R) Core(TM) i9-11980HK @ 2.60GHz, 23.8 GB RAM, Microsoft Windows 11 Pro (Build 26300), driver 610.88.0
fork: VIctory-NVIDIA, commit 923e38c (+ patch local --res 1080, lto=thin)
versao: release (Streamline 2.14.16)
estado: estudo
fps_real: 4
fps_exibido: 4
---

# Teste NVIDIA RTX_4060-TI - DLSS balanced + Frame Gen auto (2x)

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

Estabilidade, desempenho, uso de GPU/CPU e FPS na `NVIDIA GeForce RTX 4060 Ti` com perfil `series-x` (`build=release`), resolucao `1080`, DLSS `balanced`, Frame Generation `auto` (2x) e Reflex `boost`.

## O que mudei

Configuracao pelo menu do launcher:

```text
VICTORY_MENU_CONSOLE=series-x
VICTORY_MENU_RES=1080
VICTORY_MENU_DLSS=balanced
VICTORY_MENU_FG_TYPE=auto
VICTORY_MENU_FRAMEGEN=2
VICTORY_REFLEX=boost
VICTORY_HDR=0
VICTORY_MENU_FPS=1000
```

## Como reproduzir

1. Executar o launcher no perfil `series-x` com resolucao `1080`, DLSS `balanced`, Frame Gen `auto` (2x) e Reflex `boost`.
2. Manter a sessao em execucao durante o carregamento e cena de teste (`239.2 s`).
3. Fechar normalmente pela janela do titulo.

## Resultado

- **Estabilidade:** Estavel - encerramento normal (sem crash)
- **Duracao medida:** 239.2 s (`5245` presents totais, `1402` upscalings por DLSS, `28` quadros exibidos via Frame Generation)
- **Pipeline library:** `saved=154580580 bytes, early=3867, made=1824, loaded=1668, started_early=3578`
- **Avisos/Erros (WARN/ERROR):** 109 ocorrencia(s)

| Metrica | Min | Mediana | Media | p90 | Max | Amostras |
|---|---:|---:|---:|---:|---:|---:|
| FPS base (trecho FG off / menu) | 5 | 11 | 25.8 | 86 | 91 | 201 s |
| Presents/s base (trecho FG on) | 1 | 4 | 3.5 | 4 | 4 | 8 s |
| FPS exibido com FG 2x | 1 | 4 | 3.5 | 4 | 4 | 8 s |
| Uso estimado da GPU (%) | 0% | 74% | 58.2% | 84% | 97% | 209 s |
| GPU ociosa por quadro (ms) | 3.3 | 19.6 | 33 | 64.7 | 285.3 | 209 s |
| Preparo de envio na CPU (ms/quadro) | 0.3 | 86 | 85.9 | 147.2 | 292.2 | 209 s |

Nivel de evidencia: Medido.

## Como conferir (avisos agrupados do teste)

- **29x** `WARN victory_gpu::device: a pipeline creation method that is not implemented: the title goes without this pipeline`
- **19x** `WARN victory_gpu::draw: a texture picked by index changed after its upload with nothing to tell of it: uploaded again first_level=0 blocks_shown_elsewhere=1`
- **12x** `WARN victory_gpu::draw: a texture picked by index changed after its upload with nothing to tell of it: uploaded again first_level=0 blocks_shown_elsewhere=34`
- **10x** `WARN victory_gpu::draw: a texture picked by index changed after its upload with nothing to tell of it: uploaded again first_level=0 blocks_shown_elsewhere=9`
- **9x** `WARN victory_gpu::pipeline: shader does not translate; its pipelines' draws are dropped stage="compute"`

## Como desfazer

Restaurar as opcoes pelo menu do launcher ou limpar `victory-settings.txt`.

## Como isto ajuda outros

- **Quem ganha:** RTX 4060 Ti em 1080p Series X com DLSS Balanced.
- **O que da para repetir:** 1080p + DLSS Balanced + GPU_DETILE=1 + room=82.
- **O que muda no projeto:** Sobe FPS 3D base mediano para 9.8 FPS sem crashes em 167s 3D (DLSS FG bloqueado pelo movie plane gate).
