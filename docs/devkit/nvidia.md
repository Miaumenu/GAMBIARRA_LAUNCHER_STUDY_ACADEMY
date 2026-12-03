---
title: Devkit — NVIDIA
---

# Devkit: NVIDIA (GeForce)

As GeForce RTX têm em hardware quase tudo o que o título pede (mesh shaders, rasterização conservadora, baricêntricas, ReBAR). O que sobra são diferenças de arquitetura em relação ao RDNA 2 do console e o custo da própria camada. Até agora, as medições em NVIDIA foram feitas com o **motor de referência** (VIctory / AconteseNvidia), não com o GambiarraLauncher.

## Gerações e o que esperar

| Geração | Exemplos | Mesh shaders | Tamanho de onda | DLSS | Frame gen | Faixa |
|---|---|---|---|---|---|---|
| Pascal e anteriores | GTX 1060, GTX 1080 | <i class="i i-nao"></i> (precisam de [R-003](/funciona/r-003-emulacao-mesh)) | 32 | <i class="i i-nao"></i> | FSR 3 | F0 |
| Turing RTX | RTX 2060, RTX 2080 | <i class="i i-ok"></i> | 32 | <i class="i i-ok"></i> | FSR 3 | F1 |
| Ampere | RTX 3060 Ti, RTX 3070 Ti | <i class="i i-ok"></i> | 32 | <i class="i i-ok"></i> | FSR 3 (DLSS FG não) | F1 |
| Ada | RTX 4060 Ti, RTX 4070 | <i class="i i-ok"></i> | 32 | <i class="i i-ok"></i> | DLSS FG ou FSR 3 | F1–F2 |
| Blackwell | RTX 50 | <i class="i i-ok"></i> | 32 | <i class="i i-ok"></i> | DLSS FG multiplicado ou FSR 3 | F2 |

<span class="ev t">Terceiros</span> para o que vem do fabricante.

## O que já medimos (motor de referência)

| Placa | Quem | Resultado | Onde ver |
|---|---|---|---|
| RTX 3060 Ti 8 GB, i5-12600K, 15,7 GB | dono do projeto | ~14–15 fps reais; quadro limitado pela espera entre CPU e placa (25,5 ms de "title memory read"); 19 GB de RAM numa máquina de 15,7 GB; quatro variáveis de memória baixaram o p90 de 134–407 para 107 ms | [Tracker](/estudos/tracker-rtx), [Melhorias](/estudos/melhorias-motor) |
| RTX 4060 Ti 16 GB, i9-11980HK, 23,8 GB | juliemantrov | Com DLSS Balanced e frame gen 2×: 7 quadros reais por segundo viram 14 exibidos; GPU ~30% ocupada e CPU ~101 ms por quadro preparando o envio; cache de pipelines gravou 0 bytes | [relatório](https://github.com/Miaumenu/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/tree/main/colaboradores/nvidia/rtx-4060-ti/juliemantrov) |
| RTX 3070 Ti | NexBlooD | Aguardando o primeiro relatório | [pasta](https://github.com/Miaumenu/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/tree/main/colaboradores/nvidia/rtx-3070-ti/nexblood) |

<span class="ev m">Medido</span> As duas placas medidas mostram o mesmo: a GPU espera, e a CPU da camada é o limite.

## Partes do devkit que mais importam para NVIDIA

### Ondas de 32 lanes

O console roda ondas de 32 e de 64; as GeForce, só de 32. Dois programas de compute escritos para 64 lanes não são traduzidos e os passes deles somem (N4). É o inverso do problema da RX 550. A saída é o tradutor emular uma onda de 64 com duas de 32. [Fontes públicas](./fontes-publicas)

### Pipelines e o FSR 4 do console

Em todas as sessões aparecem chamadas aos métodos de criação de pipeline `0x218` e `0x1c8`, sem implementação, e 29 "FSR4 FAILED". O FSR 4 não é esperado em RTX. O caminho é o FSR 3 pelo loader de PC, ou o DLSS do próprio motor de referência. [4.10](/estudos/cache-fsr-abertura)

### Frame generation

O DLSS Frame Generation só existe da RTX 40 em diante; na RTX 30, o caminho é o FSR 3. O teste da RTX 4060 Ti confirma a regra do estudo: com 7 quadros reais, o frame gen mostra 14, mas a resposta continua a de 7 fps. Frame gen só vale depois de 20–25 fps reais.

### Heap de descritores

O título pede 1.245.184 vistas; os headers públicos do D3D12 fixam 1.000.000 para os tiers 1 e 2. As vistas além do limite leem slot nulo (N5).

## O que testar primeiro

| Prioridade | Teste | Por quê |
|---|---|---|
| 1 | Rodar o **GambiarraLauncher** numa RTX | Nunca foi feito; mostra quanto o nosso motor está atrás do motor de referência na mesma máquina |
| 2 | Relatório da RTX 3070 Ti | Terceira placa NVIDIA, mesma geração da 3060 Ti com mais potência |
| 3 | Cache de pipelines | O 0 byte apareceu também no motor de referência; ver se a correção da [4.12](/estudos/cache-fsr-abertura) vale lá |

## Forks da via NVIDIA

- **VIctory-NVIDIA** e **AconteseNvidia 0.2.4**: o motor de referência, usado nas medições. [5.1](/estudos/motor-referencia)
- **victory-8gb**: fork para placas NVIDIA de 8 GB. [5.1](/estudos/motor-referencia)
