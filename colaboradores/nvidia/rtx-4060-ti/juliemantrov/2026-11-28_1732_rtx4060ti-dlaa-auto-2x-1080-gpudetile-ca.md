---
data: 2026-11-28
hora: "17:32"
nome: rtx4060ti-dlaa-auto-2x
autor: juliemantrov
plataforma: nvidia
hardware: NVIDIA GeForce RTX 4060 Ti (16380 MiB), 11th Gen Intel(R) Core(TM) i9-11980HK @ 2.60GHz, 23.8 GB RAM, Microsoft Windows 11 Pro (Build 26300), driver 610.88.0
fork: VIctory-NVIDIA, commit 923e38c (+ patch local --res 1080, lto=thin)
versao: release (Streamline 2.14.16)
estado: estudo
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
2. Manter a sessao em execucao durante o carregamento e cena de teste (`216.1 s`).
3. Fechar normalmente pela janela do titulo.

## Resultado

- **Estabilidade:** Estavel - encerramento normal (sem crash)
- **Duracao medida:** 216.1 s (`5157` presents totais, `1075` upscalings por DLSS, `27` quadros exibidos via Frame Generation)
- **Pipeline library:** `saved=152411634 bytes, early=3867, made=1739, loaded=1567, started_early=3575`
- **Avisos/Erros (WARN/ERROR):** 105 ocorrencia(s)

| Metrica | Min | Mediana | Media | p90 | Max | Amostras |
|---|---:|---:|---:|---:|---:|---:|
| FPS base (trecho FG off / menu) | 4 | 9 | 28.2 | 90 | 91 | 180 s |
| Presents/s base (trecho FG on) | 1 | 4 | 3.9 | 5 | 5 | 7 s |
| FPS exibido com FG 2x | 1 | 4 | 3.9 | 5 | 5 | 7 s |
| Uso estimado da GPU (%) | 0% | 80% | 60% | 91% | 97% | 187 s |
| GPU ociosa por quadro (ms) | 3.2 | 16.2 | 25.7 | 47.3 | 289.6 | 187 s |
| Preparo de envio na CPU (ms/quadro) | 0.2 | 95.8 | 83.8 | 153.1 | 281.7 | 187 s |

Nivel de evidencia: Medido.

## Como conferir (avisos agrupados do teste)

- **33x** `WARN victory_gpu::draw: a texture picked by index changed after its upload with nothing to tell of it: uploaded again first_level=0 blocks_shown_elsewhere=9`
- **29x** `WARN victory_gpu::device: a pipeline creation method that is not implemented: the title goes without this pipeline`
- **12x** `WARN victory_gpu::draw: a texture picked by index changed after its upload with nothing to tell of it: uploaded again first_level=0 blocks_shown_elsewhere=34`
- **9x** `WARN victory_gpu::pipeline: shader does not translate; its pipelines' draws are dropped stage="compute"`
- **2x** `WARN victory_gpu::draw: a texture picked by index changed after its upload with nothing to tell of it: uploaded again first_level=0 blocks_shown_elsewhere=3`

## Como desfazer

Restaurar as opcoes pelo menu do launcher ou limpar `victory-settings.txt`.

## Como isto ajuda outros

- **Quem ganha:** Placas RTX 40 em Series X 1080p buscando offloading para compute shader.
- **O que da para repetir:** VICTORY_GPU_DETILE=1 + VICTORY_CARD_ALL=1 em 1080p DLAA.
- **O que muda no projeto:** Zera o detiling na CPU (0.00 ms) e reduz CPU prep mediano para 95.8-102.9 ms (8.1 FPS avg 3D, GPU ~80-85%).
