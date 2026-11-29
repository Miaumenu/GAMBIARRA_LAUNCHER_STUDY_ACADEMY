---
data: 2026-11-28
hora: "17:37"
nome: rtx4060ti-dlaa-auto-2x
autor: juliemantrov
plataforma: nvidia
hardware: NVIDIA GeForce RTX 4060 Ti (16380 MiB), 11th Gen Intel(R) Core(TM) i9-11980HK @ 2.60GHz, 23.8 GB RAM, Microsoft Windows 11 Pro (Build 26300), driver 610.88.0
fork: VIctory-NVIDIA, commit 923e38c (+ patch local --res 1080, lto=thin)
versao: release (Streamline 2.14.16)
estado: nao-funciona
fps_real: 4
fps_exibido: 4
---

# Teste NVIDIA RTX_4060-TI - DLSS dlaa + Frame Gen auto (2x)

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

Estabilidade, desempenho, uso de GPU/CPU e FPS na `NVIDIA GeForce RTX 4060 Ti` com perfil `series-x` (`build=release`), resolucao `1080`, DLSS `dlaa`, Frame Generation `auto` (2x) e Reflex `boost`.

## O que mudei

Configuracao pelo menu do launcher:

```text
VICTORY_MENU_CONSOLE=series-x
VICTORY_MENU_RES=1080
VICTORY_MENU_DLSS=dlaa
VICTORY_MENU_FG_TYPE=auto
VICTORY_MENU_FRAMEGEN=2
VICTORY_REFLEX=boost
VICTORY_HDR=0
VICTORY_MENU_FPS=1000
```

## Como reproduzir

1. Executar o launcher no perfil `series-x` com resolucao `1080`, DLSS `dlaa`, Frame Gen `auto` (2x) e Reflex `boost`.
2. Manter a sessao em execucao durante o carregamento e cena de teste (`131.6 s`).
3. Fechar normalmente pela janela do titulo.

## Resultado

- **Estabilidade:** Crash OOM (memory allocation failed em 23.8 GB RAM com room=93%)
- **Duracao medida:** 131.6 s (`4253` presents totais, `405` upscalings por DLSS, `27` quadros exibidos via Frame Generation)
- **Pipeline library:** `n/d`
- **Avisos/Erros (WARN/ERROR):** 255 ocorrencia(s)

| Metrica | Min | Mediana | Media | p90 | Max | Amostras |
|---|---:|---:|---:|---:|---:|---:|
| FPS base (trecho FG off / menu) | 4 | 53 | 41.3 | 90 | 91 | 102 s |
| Presents/s base (trecho FG on) | 1 | 4 | 3.9 | 5 | 5 | 7 s |
| FPS exibido com FG 2x | 1 | 4 | 3.9 | 5 | 5 | 7 s |
| Uso estimado da GPU (%) | 0% | 32% | 44.5% | 90% | 100% | 109 s |
| GPU ociosa por quadro (ms) | 0 | 16.3 | 35.6 | 83.7 | 683.9 | 109 s |
| Preparo de envio na CPU (ms/quadro) | 0.3 | 83.3 | 79 | 217.7 | 452.1 | 109 s |

Nivel de evidencia: Medido.

## Como conferir (avisos agrupados do teste)

- **191x** `WARN victory_gpu::draw: a texture picked by index changed after its upload with nothing to tell of it: uploaded again first_level=0 blocks_shown_elsewhere=9`
- **29x** `WARN victory_gpu::device: a pipeline creation method that is not implemented: the title goes without this pipeline`
- **9x** `WARN victory_gpu::pipeline: shader does not translate; its pipelines' draws are dropped stage="compute"`
- **6x** `WARN victory_gpu::draw: a texture picked by index changed after its upload with nothing to tell of it: uploaded again first_level=0 blocks_shown_elsewhere=34`
- **3x** `WARN victory_gpu::draw: a texture picked by index changed after its upload with nothing to tell of it: uploaded again first_level=0 blocks_shown_elsewhere=127`

## Como desfazer

Restaurar as opcoes pelo menu do launcher ou limpar `victory-settings.txt`.

## Como isto ajuda outros

- **Quem ganha:** PCs com ~24 GB de RAM rodando Series X + GPU_DETILE=1.
- **O que da para repetir:** Nao repetir VICTORY_TEXTURE_ROOM_PERCENT=93 + WIDE_CHUNK=32 + WAIT_SPIN=250 + WIDE_THREADS=8 em 23.8 GB RAM.
- **O que muda no projeto:** Registra limite de estabilidade: room=93% causou crash OOM aos 77s 3D (usado room=78% nos testes seguintes).
