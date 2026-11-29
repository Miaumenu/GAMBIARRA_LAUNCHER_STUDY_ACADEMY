---
data: 2026-11-28
hora: "17:52"
nome: rtx4060ti-performance-dlss-6x
autor: juliemantrov
plataforma: nvidia
hardware: NVIDIA GeForce RTX 4060 Ti (16380 MiB), 11th Gen Intel(R) Core(TM) i9-11980HK @ 2.60GHz, 23.8 GB RAM, Microsoft Windows 11 Pro (Build 26300), driver 610.88.0
fork: VIctory-NVIDIA, commit 923e38c (+ patch local --res 1080, lto=thin)
versao: release (Streamline 2.14.16)
estado: estudo
fps_real: 5
fps_exibido: 5
---

# Teste NVIDIA RTX_4060-TI - DLSS performance + Frame Gen dlss (6x)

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

Estabilidade, desempenho, uso de GPU/CPU e FPS na `NVIDIA GeForce RTX 4060 Ti` com perfil `series-x` (`build=release`), resolucao `1080`, DLSS `performance`, Frame Generation `dlss` (6x) e Reflex `n/d`.

## O que mudei

Configuracao pelo menu do launcher:

```text
VICTORY_MENU_CONSOLE=series-x
VICTORY_MENU_RES=1080
VICTORY_MENU_DLSS=performance
VICTORY_MENU_FG_TYPE=dlss
VICTORY_MENU_FRAMEGEN=6
VICTORY_REFLEX=n/d
VICTORY_HDR=n/d
VICTORY_MENU_FPS=1000
```

## Como reproduzir

1. Executar o launcher no perfil `series-x` com resolucao `1080`, DLSS `performance`, Frame Gen `dlss` (6x) e Reflex `n/d`.
2. Manter a sessao em execucao durante o carregamento e cena de teste (`284 s`).
3. Fechar normalmente pela janela do titulo.

## Resultado

- **Estabilidade:** Estavel - encerramento normal (sem crash)
- **Duracao medida:** 284 s (`5531` presents totais, `1894` upscalings por DLSS, `27` quadros exibidos via Frame Generation)
- **Pipeline library:** `n/d`
- **Avisos/Erros (WARN/ERROR):** 128 ocorrencia(s)

| Metrica | Min | Mediana | Media | p90 | Max | Amostras |
|---|---:|---:|---:|---:|---:|---:|
| FPS base (trecho FG off / menu) | 5 | 11 | 22.6 | 66 | 91 | 242 s |
| Presents/s base (trecho FG on) | 1 | 5 | 3.9 | 5 | 5 | 7 s |
| FPS exibido com FG 6x | 1 | 5 | 3.9 | 5 | 5 | 7 s |
| Uso estimado da GPU (%) | 0% | 84% | 69.3% | 95% | 100% | 249 s |
| GPU ociosa por quadro (ms) | 0 | 13 | 21.6 | 41.6 | 262.3 | 249 s |
| Preparo de envio na CPU (ms/quadro) | 0.3 | 79.3 | 79.8 | 139.3 | 237.4 | 249 s |

Nivel de evidencia: Medido.

## Como conferir (avisos agrupados do teste)

- **33x** `WARN victory_gpu::draw: a texture picked by index changed after its upload with nothing to tell of it: uploaded again first_level=0 blocks_shown_elsewhere=1`
- **29x** `WARN victory_gpu::device: a pipeline creation method that is not implemented: the title goes without this pipeline`
- **19x** `WARN victory_gpu::draw: a texture picked by index changed after its upload with nothing to tell of it: uploaded again first_level=0 blocks_shown_elsewhere=34`
- **9x** `WARN victory_gpu::pipeline: shader does not translate; its pipelines' draws are dropped stage="compute"`
- **8x** `WARN victory_gpu::draw: a texture picked by index changed after its upload with nothing to tell of it: uploaded again first_level=0 blocks_shown_elsewhere=127`

## Como desfazer

Restaurar as opcoes pelo menu do launcher ou limpar `victory-settings.txt`.

## Como isto ajuda outros

- **Quem ganha:** RTX 4060 Ti buscando maximo FPS base 1080p em Series X.
- **O que da para repetir:** 1080p + DLSS Performance + GPU_DETILE=1 + PORT_CONSTANTS=1 + CARD_STEPS=2 + room=78.
- **O que muda no projeto:** Estavel 215s 3D com CPU prep 81.6 ms med e 9.9 FPS med base (GPU ~86% busy).
