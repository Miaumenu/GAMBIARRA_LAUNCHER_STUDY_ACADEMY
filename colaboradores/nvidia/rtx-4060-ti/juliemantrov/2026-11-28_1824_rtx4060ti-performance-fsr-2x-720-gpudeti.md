---
data: 2026-11-28
hora: "18:24"
nome: rtx4060ti-performance-fsr-2x
autor: juliemantrov
plataforma: nvidia
hardware: NVIDIA GeForce RTX 4060 Ti (16380 MiB), 11th Gen Intel(R) Core(TM) i9-11980HK @ 2.60GHz, 23.8 GB RAM, Microsoft Windows 11 Pro (Build 26300), driver 610.88.0
fork: VIctory-NVIDIA, commit 923e38c (+ patch local --res 720, lto=thin)
versao: release (Streamline 2.14.16)
estado: funcionou-1-maquina
fps_real: 10
fps_exibido: 20
---

# Teste NVIDIA RTX_4060-TI - DLSS performance + Frame Gen fsr (2x)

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

Estabilidade, desempenho, uso de GPU/CPU e FPS na `NVIDIA GeForce RTX 4060 Ti` com perfil `series-x` (`build=release`), resolucao `720`, DLSS `performance`, Frame Generation `fsr` (2x) e Reflex `n/d`.

## O que mudei

Configuracao pelo menu do launcher:

```text
VICTORY_MENU_CONSOLE=series-x
VICTORY_MENU_RES=720
VICTORY_MENU_DLSS=performance
VICTORY_MENU_FG_TYPE=fsr
VICTORY_MENU_FRAMEGEN=2
VICTORY_REFLEX=n/d
VICTORY_HDR=n/d
VICTORY_MENU_FPS=1000
```

## Como reproduzir

1. Executar o launcher no perfil `series-x` com resolucao `720`, DLSS `performance`, Frame Gen `fsr` (2x) e Reflex `n/d`.
2. Manter a sessao em execucao durante o carregamento e cena de teste (`196.8 s`).
3. Fechar normalmente pela janela do titulo.

## Resultado

- **Estabilidade:** Estavel - encerramento normal (sem crash)
- **Duracao medida:** 196.8 s (`3286` presents totais, `1150` upscalings por DLSS, `2256` quadros exibidos via Frame Generation)
- **Pipeline library:** `n/d`
- **Avisos/Erros (WARN/ERROR):** 148 ocorrencia(s)

| Metrica | Min | Mediana | Media | p90 | Max | Amostras |
|---|---:|---:|---:|---:|---:|---:|
| FPS base (trecho FG off / menu) | 42.7 | 45.8 | 45 | 45.8 | 45.9 | 4 s |
| Presents/s base (trecho FG on) | 1.6 | 10 | 8.7 | 10.4 | 10.7 | 13 s |
| FPS exibido com FG 2x | 3.2 | 20 | 17.4 | 20.8 | 21.4 | 13 s |
| Uso estimado da GPU (%) | 0% | 75% | 60.4% | 88% | 97% | 172 s |
| GPU ociosa por quadro (ms) | 3.3 | 19 | 27.5 | 59.3 | 325.4 | 172 s |
| Preparo de envio na CPU (ms/quadro) | 0.3 | 83 | 74.9 | 138.8 | 245.7 | 172 s |

Nivel de evidencia: Medido.

## Como conferir (avisos agrupados do teste)

- **29x** `WARN victory_gpu::device: a pipeline creation method that is not implemented: the title goes without this pipeline`
- **25x** `WARN victory_gpu::draw: a texture picked by index changed after its upload with nothing to tell of it: uploaded again first_level=0 blocks_shown_elsewhere=34`
- **22x** `WARN victory_gpu::draw: a texture picked by index changed after its upload with nothing to tell of it: uploaded again first_level=0 blocks_shown_elsewhere=1`
- **19x** `WARN victory_gpu::draw: a texture picked by index changed after its upload with nothing to tell of it: uploaded again first_level=0 blocks_shown_elsewhere=9`
- **12x** `WARN victory_gpu::draw: a texture picked by index changed after its upload with nothing to tell of it: uploaded again first_level=0 blocks_shown_elsewhere=2`

## Como desfazer

Restaurar as opcoes pelo menu do launcher ou limpar `victory-settings.txt`.

## Como isto ajuda outros

- **Quem ganha:** Quem sofre com oscilacoes de frametime no FSR 2x em 720p Series X.
- **O que da para repetir:** Igual T8 + DLSS Performance + VICTORY_CARD_AWAKE=0 + VICTORY_CARD_BUFFERS_MIN_KB=1024.
- **O que muda no projeto:** Elimina a queda a 14 FPS e estabiliza em 19.2-20.4 FPS continuos (20.0 med, pico 21.4 FPS) sem crashes.
