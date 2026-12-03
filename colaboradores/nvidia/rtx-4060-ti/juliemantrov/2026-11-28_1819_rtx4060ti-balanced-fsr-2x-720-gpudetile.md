---
data: 2026-11-28
hora: "18:19"
nome: rtx4060ti-balanced-fsr-2x
autor: juliemantrov
plataforma: nvidia
hardware: NVIDIA GeForce RTX 4060 Ti (16380 MiB), 11th Gen Intel(R) Core(TM) i9-11980HK @ 2.60GHz, 23.8 GB RAM, Microsoft Windows 11 Pro (Build 26300), driver 610.88.0
fork: VIctory-NVIDIA, commit 923e38c (+ patch local --res 720, lto=thin)
versao: release (Streamline 2.14.16)
estado: funcionou-1-maquina
fps_real: 10.1
fps_exibido: 20.2
---

# Teste NVIDIA RTX_4060-TI - DLSS balanced + Frame Gen fsr (2x)

**Fork usado:** VIctory-NVIDIA, commit 923e38c (+ patch local --res 720, lto=thin)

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

Estabilidade, desempenho, uso de GPU/CPU e FPS na `NVIDIA GeForce RTX 4060 Ti` com perfil `series-x` (`build=release`), resolucao `720`, DLSS `balanced`, Frame Generation `fsr` (2x) e Reflex `n/d`.

## O que mudei

Configuracao pelo menu do launcher:

```text
VICTORY_MENU_CONSOLE=series-x
VICTORY_MENU_RES=720
VICTORY_MENU_DLSS=balanced
VICTORY_MENU_FG_TYPE=fsr
VICTORY_MENU_FRAMEGEN=2
VICTORY_REFLEX=n/d
VICTORY_HDR=n/d
VICTORY_MENU_FPS=1000
```

## Como reproduzir

1. Executar o launcher no perfil `series-x` com resolucao `720`, DLSS `balanced`, Frame Gen `fsr` (2x) e Reflex `n/d`.
2. Manter a sessao em execucao durante o carregamento e cena de teste (`200.4 s`).
3. Fechar normalmente pela janela do titulo.

## Resultado

- **Estabilidade:** Estavel - encerramento normal (sem crash)
- **Duracao medida:** 200.4 s (`3323` presents totais, `1189` upscalings por DLSS, `2300` quadros exibidos via Frame Generation)
- **Pipeline library:** `n/d`
- **Avisos/Erros (WARN/ERROR):** 198 ocorrencia(s)

| Metrica | Min | Mediana | Media | p90 | Max | Amostras |
|---|---:|---:|---:|---:|---:|---:|
| FPS base (trecho FG off / menu) | 42.5 | 45.3 | 44.8 | 45.4 | 46 | 4 s |
| Presents/s base (trecho FG on) | 1.5 | 10.1 | 8.8 | 11.1 | 11.3 | 13 s |
| FPS exibido com FG 2x | 3 | 20.2 | 17.7 | 22.2 | 22.6 | 13 s |
| Uso estimado da GPU (%) | 0% | 74% | 55.6% | 83% | 100% | 175 s |
| GPU ociosa por quadro (ms) | 0 | 21.7 | 31.3 | 49.3 | 259.7 | 175 s |
| Preparo de envio na CPU (ms/quadro) | 0.3 | 84.5 | 77.9 | 138.9 | 211.1 | 175 s |

Nivel de evidencia: Medido.

## Como conferir (avisos agrupados do teste)

- **55x** `WARN victory_gpu::draw: a texture picked by index changed after its upload with nothing to tell of it: uploaded again first_level=0 blocks_shown_elsewhere=9`
- **53x** `WARN victory_gpu::draw: a texture picked by index changed after its upload with nothing to tell of it: uploaded again first_level=0 blocks_shown_elsewhere=34`
- **29x** `WARN victory_gpu::device: a pipeline creation method that is not implemented: the title goes without this pipeline`
- **20x** `WARN victory_gpu::draw: a texture picked by index changed after its upload with nothing to tell of it: uploaded again first_level=0 blocks_shown_elsewhere=127`
- **9x** `WARN victory_gpu::pipeline: shader does not translate; its pipelines' draws are dropped stage="compute"`

## Como desfazer

Restaurar as opcoes pelo menu do launcher ou limpar `victory-settings.txt`.

## Como isto ajuda outros

- **Quem ganha:** Placas RTX 40/30/20 precisando de Frame Generation ativo mesmo com video Bink na abertura.
- **O que da para repetir:** 720p + DLSS Balanced + --fg-type fsr + --framegen 2 + AMBIENT=0 + WATER_LIGHT=0.
- **O que muda no projeto:** Supera o movie gate usando FSR 2x (0 falhas de dispatch) e atinge 20.3-20.4 FPS em cena 3D (com queda pontual a ~14 FPS).
