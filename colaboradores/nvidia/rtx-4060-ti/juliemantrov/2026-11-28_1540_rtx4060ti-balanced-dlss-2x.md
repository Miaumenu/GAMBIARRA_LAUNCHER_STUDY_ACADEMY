---
data: 2026-11-28
hora: "15:40"
nome: rtx4060ti-balanced-dlss-2x
autor: juliemantrov
plataforma: nvidia
fork: VIctory (motor de referência, variáveis VICTORY_*), commit não informado
hardware: NVIDIA GeForce RTX 4060 Ti (16380 MiB), 11th Gen Intel(R) Core(TM) i9-11980HK @ 2.60GHz, 23.8 GB RAM, Microsoft Windows 11 Pro (Build 26300), driver 610.88.0
versao: release (Streamline 2.14.16)
estado: estudo
fps_real: 7
fps_exibido: 14
---

# Teste NVIDIA RTX_4060-TI - DLSS balanced + Frame Gen dlss (2x)

**Fork usado:** VIctory, o motor de referência (variáveis `VICTORY_*`), com Streamline 2.14.16. Commit não informado. Campo preenchido na revisão; a autora pode corrigir.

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

Estabilidade, desempenho, uso de GPU/CPU e FPS na `NVIDIA GeForce RTX 4060 Ti` com perfil `series-s` (`build=release`), resolucao `1080to1440`, DLSS `balanced`, Frame Generation `dlss` (2x) e Reflex `boost`.

## O que mudei

Configuracao pelo menu do launcher:

```text
VICTORY_MENU_CONSOLE=series-s
VICTORY_MENU_RES=1080to1440
VICTORY_MENU_DLSS=balanced
VICTORY_MENU_FG_TYPE=dlss
VICTORY_MENU_FRAMEGEN=2
VICTORY_REFLEX=boost
VICTORY_HDR=0
VICTORY_MENU_FPS=1000
```

## Como reproduzir

1. Executar o launcher no perfil `series-s` com resolucao `1080to1440`, DLSS `balanced`, Frame Gen `dlss` (2x) e Reflex `boost`.
2. Manter a sessao em execucao durante o carregamento e cena de teste (`169.8 s`).
3. Fechar normalmente pela janela do titulo.

## Resultado

- **Estabilidade:** Estavel - encerramento normal (sem crash)
- **Duracao medida:** 169.8 s (`3617` presents totais, `611` upscalings por DLSS, `1219` quadros exibidos via Frame Generation)
- **Pipeline library:** `saved=0 bytes, early=3866, made=1570, loaded=1597, started_early=3570`
- **Avisos/Erros (WARN/ERROR):** 409 ocorrencia(s)

| Metrica | Min | Mediana | Media | p90 | Max | Amostras |
|---|---:|---:|---:|---:|---:|---:|
| FPS base (trecho FG off / menu) | 22 | 37 | 57.3 | 91 | 91 | 51 s |
| Presents/s base (trecho FG on) | 1 | 7 | 6.9 | 10 | 14 | 89 s |
| FPS exibido com FG 2x | 1 | 14 | 13.7 | 20 | 28 | 89 s |
| Uso estimado da GPU (%) | 0% | 30% | 30.1% | 56% | 67% | 140 s |
| GPU ociosa por quadro (ms) | 7.4 | 48.2 | 94 | 203.8 | 1917 | 140 s |
| Preparo de envio na CPU (ms/quadro) | 0.4 | 101.1 | 101.5 | 209.6 | 1213.5 | 140 s |

Nivel de evidencia: Medido.

## Como conferir (avisos agrupados do teste)

- **253x** `WARN streamline: dlfgPresent.cpp:1323 Frame rate over 100.00ms, reseting frame timer`
- **55x** `WARN victory_gpu::draw: a texture picked by index changed after its upload with nothing to tell of it: uploaded again first_level=0 blocks_shown_elsewhere=9`
- **45x** `WARN victory_gpu::draw: a texture picked by index changed after its upload with nothing to tell of it: uploaded again first_level=0 blocks_shown_elsewhere=34`
- **29x** `WARN victory_gpu::device: a pipeline creation method that is not implemented: the title goes without this pipeline`
- **3x** `WARN victory_gpu::draw: a texture picked by index changed after its upload with nothing to tell of it: uploaded again first_level=0 blocks_shown_elsewhere=127`

## Como desfazer

Restaurar as opcoes pelo menu do launcher ou limpar `victory-settings.txt`.

## Como isto ajuda outros

*Seção preenchida na revisão a partir dos números do relatório; a autora pode corrigir.*

- **Quem ganha:** quem tem RTX 40 e pensa em ligar o DLSS Frame Generation; vale também para quem usa FSR 3 em outras placas.
- **O que dá para repetir:** a mesma configuração do menu (`series-s`, `1080to1440`, DLSS `balanced`, FG `dlss` 2×, Reflex `boost`), para comparar em outra placa NVIDIA.
- **O que muda no projeto:** reforça que frame gen só ajuda com fps real alto (com 7 quadros reais, o frame gen mostra 14, mas a resposta continua a de 7 fps; só vale depois de 20–25 fps reais). Mostra que a GPU fica ~30% ocupada e a CPU da camada é o limite (~101 ms por quadro), e que o cache de pipelines grava 0 byte.
