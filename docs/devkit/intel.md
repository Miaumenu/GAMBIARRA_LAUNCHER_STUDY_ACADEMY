---
title: Devkit — Intel
---

# Devkit: Intel (Arc e integradas)

::: warning Ainda sem medição de GPU Intel
Ninguém testou o título numa placa Intel até agora. Esta página diz o que esperar e o que medir primeiro. Quem tiver Arc ou gráfico integrado Intel pode abrir a pasta `colaboradores/intel/<placa>/<seu-login>/`.
:::

## Duas famílias

| Família | Exemplos | Mesh shaders | ReBAR | Upscaling e frame gen | Faixa provável |
|---|---|---|---|---|---|
| **Arc dedicadas** | A580, A750, A770, B570, B580 | <i class="i i-ok"></i> | necessário (a Intel recomenda ReBAR ligado) | XeSS; XeSS Frame Generation nas Arc; FSR 3 | F1 |
| **Integradas Xe** | Iris Xe, UHD (11ª–14ª geração) | <i class="i i-nao"></i> provável (precisariam de [R-003](/funciona/r-003-emulacao-mesh)) | memória única | FSR 3; XeSS pelo caminho DP4a | F0 |
| **Arc integradas** | Core Ultra | <i class="i i-ok"></i> | memória única | XeSS; FSR 3 | F0–F1 |

<span class="ev t">Terceiros</span> para o que vem do fabricante. <span class="ev s">Suposição</span> para o comportamento com o título.

## O que já sabemos: a CPU Intel

Mesmo sem GPU Intel testada, a **CPU** Intel já foi medida. O console usa CPU AMD Zen 2, e algumas instruções dela (`CLZERO`, `MONITORX/MWAITX`, `RDPRU`, `EXTRQ`/`INSERTQ`) não existem nos processadores Intel. Cada uma vira uma exceção tratada pela camada. Numa sessão de 40 minutos com um i5-12600K foram ~2,1 milhões de instruções emuladas. Ainda falta medir quanto isso custa por quadro. <span class="ev m">Medido</span> (contagem) · [4.13](/estudos/cpu-fallback)

As aproximações de `RDPRU` e `MONITORX` podem mudar o tempo de espera que o título mede. Isso pode explicar travas que só acontecem em CPUs Intel. <span class="ev s">Suposição</span>

## Partes do devkit que mais importam para Intel

### Tamanho de onda

As GPUs Intel não rodam ondas de 64 lanes. Os dois programas wave64 que falham na RTX (N4) devem falhar também aqui. <span class="ev s">Suposição</span> Para conferir: o log de capacidades (`WaveLaneCountMin/Max`).

### Memória única nas integradas

Nas integradas, CPU e GPU usam a mesma memória, como no console. O D3D12 informa isso (`UMA` / `CacheCoherentUMA`). A camada pode evitar boa parte das cópias, mas a memória total do PC passa a ser dividida entre o jogo e o "vídeo". <span class="ev s">Suposição</span>

### Upscaling

O título usa FSR, que roda em qualquer placa DX12, então o caminho do FSR 3 pelo loader de PC ([4.10](/estudos/cache-fsr-abertura)) vale aqui também. O XeSS da Intel exigiria uma integração própria, sem ganho garantido. <span class="ev s">Suposição</span>

## O que testar primeiro

| Prioridade | Teste | O que registrar |
|---|---|---|
| 1 | Rodar com `gambiarra-cli preset show` e guardar as capacidades | Shader Model, mesh shaders, tamanho de onda, ReBAR, UMA |
| 2 | Chegar à tela inicial | Se trava, em qual ponto e com qual mensagem |
| 3 | Uma corrida de 5 minutos na cena de abertura | fps real, p90, RAM, VRAM e contagem de instruções emuladas |

Os resultados entram em `colaboradores/intel/<placa>/<seu-login>/`, com o fork usado no começo do relatório.
