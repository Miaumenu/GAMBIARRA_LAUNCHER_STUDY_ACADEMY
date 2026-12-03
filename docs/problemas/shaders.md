---
aside: false
title: Shaders
---

# Problemas de shaders

O título traz shaders já compilados para a GPU do console. A camada traduz cada um para DXIL, o formato do D3D12 no PC. Quando a tradução falha, ou a placa não tem o recurso que o shader usa, aquele pedaço da imagem some, e o log diz qual foi.

## Pelo sinal no log

| Sinal no log | O que acontece na tela | Causa | O que fazer |
|---|---|---|---|
| `drawn=0` e `dispatched=0` em todos os quadros; `Unsupported bit-flag set (root signature flags c00)` | Nada é desenhado | Windows 10 sem Shader Model 6.6 | [R-001 Agility SDK](/funciona/r-001-agility-sdk) |
| Poucos draws por quadro (~280) e GPU quase parada, em placa sem mesh shaders | Abertura aparece, mundo 3D não | Os mesh shaders (cerca de 35% dos shaders do título) não rodam | [R-003 Emulação de mesh](/funciona/r-003-emulacao-mesh) |
| `shader does not translate; its pipelines' draws are dropped stage="compute"` | Passes de compute faltando | Programas escritos para ondas de 64 em placa que só roda ondas de 32 (GeForce, Intel) | Ainda sem correção: o tradutor precisa emular uma onda de 64 com duas de 32 ([N4](/estudos/tracker-rtx), [Devkit NVIDIA](/devkit/nvidia)) |
| `a pipeline creation method that is not implemented: the title goes without this pipeline` (29 por sessão) | Efeitos faltando; "FSR4 FAILED" no log | Os métodos `0x218` e `0x1c8` do D3D12 do console ainda não foram implementados | Em estudo ([H4](/estudos/hipoteses)); o caminho do FSR é o loader de PC ([4.10](/estudos/cache-fsr-abertura)) |
| Muitos draws `without a host pipeline` nos primeiros minutos | Buracos na imagem que somem depois | Pipelines ainda compilando; o cache grava 0 MB e não ajuda na próxima vez | Correção proposta em [4.12](/estudos/cache-fsr-abertura); a 2ª execução deveria vir sem buracos |
| `DXGI_ERROR_DRIVER_INTERNAL_ERROR` ao salvar o cache | Device removed, o jogo fecha | O arquivo do cache é trocado enquanto ainda está mapeado | `GAMBIARRA_LIBRARY_MAP=0` (mitigação) e [4.12](/estudos/cache-fsr-abertura) |
| ~400 draws com `SV_Barycentrics` descartados (RX 550) | Detalhes de superfície faltando | A placa não tem baricêntricas em hardware | Em estudo: emular no leitor de mesh ([Cena preta](/estudos/cena-preta)) |

## Por fabricante

| Placa | O que esperar |
|---|---|
| AMD antiga (GCN, RX 400/500) | Sem mesh shaders e sem baricêntricas: precisa de [R-003](/funciona/r-003-emulacao-mesh). Roda ondas de 64 sem problema. [Devkit AMD](/devkit/amd) |
| AMD RDNA 2 em diante | Mais perto do console: ondas de 32 e 64 e mesh shaders. [Devkit AMD](/devkit/amd) |
| NVIDIA RTX | Mesh shaders sim; ondas só de 32, então os programas de 64 caem. [Devkit NVIDIA](/devkit/nvidia) |
| Intel Arc e integradas | Ondas de 8 a 16: os programas de 64 devem cair. Integradas sem mesh shaders. [Devkit Intel](/devkit/intel) |

## O que não adianta

| Tentativa | Por quê |
|---|---|
| `GAMBIARRA_SHADER_OPT=0` para ganhar fps | Desliga as otimizações do tradutor; não é correção de fps ([Métodos](/estudos/metodos)) |
| "Compilar o shader na GPU e devolver para a CPU" | O driver compila na CPU. O que ajuda é compilar antes e guardar ([Hipóteses](/estudos/hipoteses)) |
| "Pré-carregar os shaders na VRAM" | O código é pequeno (268 MB). Pré-compilar ajuda a imagem e o carregamento, não o fps |

## Para mandar num relatório

Conte quantas vezes cada aviso de shader aparece no log (como no relatório da [RTX 4060 Ti](/placas/rtx-4060-ti)) e diga a placa: com isso dá para saber se o problema é da tradução ou do hardware.
