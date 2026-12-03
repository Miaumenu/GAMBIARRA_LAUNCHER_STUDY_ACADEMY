---
title: "Wave32 em wave64 e tiers na RX 550"
description: "Teste sintético das duas técnicas de onda e o que a RX 550 tem ou não tem."
---

# Wave32 em wave64 e tiers na RX 550

Medido em 03/12/2026 numa Radeon RX 550 de 2 GB, driver `31.0.12029.10015`, com um programa próprio e shader sintético. **Nada aqui usa shader ou arquivo do jogo**, e o jogo não foi executado. Código em `testes/wave-probe/`.

## Respostas curtas

- As **duas técnicas dão resultado idêntico** a uma onda de 32 nas operações testadas. **Medido**
- A **meia onda** (32 vivas, 32 mortas) é a mais simples, mas levou **1,97×** o tempo do pareado em carga de cálculo. **Medido**
- Com carga quase só de intrínsecos de onda, a meia onda ficou **um pouco mais rápida** (0,93× do pareado). **Medido**
- Rodar o shader sem tradução numa onda de 64 **dá resultado errado**. **Medido**
- O **pareado já existe** em parte no projeto (`GAMBIARRA_MERGE_WAVE32`) e **piorou 2–3× no jogo** nesta placa: veja [Onde vai o quadro](/estudos/quadro). O ganho do teste sintético não se transfere sozinho para o jogo.

## O que a placa informa

| Recurso (D3D12) | RX 550 | Leitura |
|---|---|---|
| Resource Binding Tier | **3** | Tem o nível máximo |
| Resource Heap Tier | **2** | Tem o nível máximo |
| Tiled Resources Tier | **2** | Existe nível 3 e 4; a placa não chega |
| Tamanho de onda | **64 apenas** | Mínimo e máximo 64 |
| Shader Model | **6.5** | Sem Agility SDK no processo de teste |
| Mesh Shader Tier | **0** | Não tem |
| Variable Rate Shading Tier | **0** | Não tem |
| Raytracing Tier | **0** | Não tem |
| Conservative Rasterization Tier | **0** | Não tem |
| `SV_Barycentrics` | **não** | Não tem |
| Heap visível com 1.245.184 vistas | **criado e lido** | Leitura certa em 999.999, 1.000.000, 1.100.000 e 1.245.183 (vistas de buffer) |

## As três formas testadas

| Forma | Como é | Correção | ALU (ms) | Intrínsecos (ms) |
|---|---|---|---|---|
| Sem tradução | `numthreads(64)`, mesmo código | **errada** | 2,30 | 1,06 |
| Meia onda | `numthreads(32)`, 32 lanes mortas | igual | 4,59 | 1,80 |
| Pareado | `numthreads(64)`, duas ondas lógicas de 32 | igual | 2,33 | 1,94 |

Mediana de 15 corridas intercaladas, 524.288 elementos; duas execuções do programa deram valores com diferença de até 0,01 ms. Os tempos valem para este shader, não para o jogo.

### Como o pareado traduz

A metade de cada lane é `h = WaveGetLaneIndex() >> 5`.

| Original (wave32) | Pareado (dentro da onda de 64) |
|---|---|
| `WaveActiveSum(v)` | soma de `h==0 ? v : 0` e de `h==1 ? v : 0`; cada lane fica com a sua |
| `WaveActiveMax(v)` | igual à soma (o neutro `0` só serve para sem sinal) |
| `WaveActiveCountBits(c)` | `c && h==0` e `c && h==1` |
| `WavePrefixSum(v)` | prefixo de 64 menos a soma da metade 0, nas lanes da metade 1 |
| `WaveReadLaneAt(v, i)` | lê `i` e `i + 32` e escolhe pela metade |
| `WaveGetLaneIndex()` | `lane & 31` |

Não é preciso enviar duas vezes e juntar depois: os dois blocos de 32 vão **no mesmo grupo de 64**, e cada operação de onda é separada por metade.

## O que o teste **não** cobre

- **`groupshared` com barreira e acesso dentro de desvio por lane.** É a causa registrada dos [27 compute recusados](/nativo/arquitetura/shaders) (esse caso é o inverso: wave64 do console em placa de 32).
- `WavePrefixSum` dentro de desvio divergente: a fórmula acima só vale com todas as lanes ativas.
- `WaveReadLaneFirst`, ballots, índice de lane variável, operações de quad, pixel shader.
- `WaveGetLaneCount()` devolve 64; o tradutor teria de trocar por 32.
- A correspondência "lane = thread do grupo" foi 100% aqui, mas a especificação não a garante.

## Recursos que faltam: caminhos a estudar

| Falta | Caminho | Estado no projeto |
|---|---|---|
| Mesh shaders | Emular por compute | [R-003](/funciona/r-003-emulacao-mesh) |
| `SV_Barycentrics` | Na emulação de mesh, emitir vértices não indexados e passar o baricêntrico como atributo | **Suposição**, não testado; ~400 draws/quadro descartados hoje |
| Rasterização conservadora | Expandir o triângulo na emulação | **Suposição**; hoje desligada |
| Ray tracing | Compute ou desligar | Ver [pendências](/nativo/a-mapear) |
| VRS | Sombrear em taxa cheia | **Inferido**: só custa desempenho |
| Mais de 1.000.000 vistas | A placa lê acima de 1.000.000 (`descritor.cpp`) | **Medido** com buffer; falta textura |

## Próximos testes, em ordem

1. **Descritor acima de 1.000.000 com textura:** com buffer já funcionou. Falta textura e conferir o limite que a camada de tradução aplica. **Suposição**
2. **Separar o que não aparece:** contar no log quantos draws caem por mesh, barycentrics, wave e pipeline recusado. Sem isso não se sabe se a onda é a causa principal.
3. **`WaveSize(32)` recusado:** aplicar meia onda ou pareado só nesse programa e comparar a imagem.
4. **`groupshared` pareado:** duplicar o vetor por metade e testar com barreiras.

## Como repetir

```powershell
.\testes\wave-probe\rodar.cmd
```

Precisa do Visual Studio 2022 com C++ e do Windows SDK 10.0.26100. Os binários vão para `%TEMP%\wave-probe`.
