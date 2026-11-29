---
title: Devkit — AMD
---

# Devkit: AMD (Radeon)

A GPU do Xbox Series é **AMD RDNA 2**. Por isso as Radeon são as parentes mais próximas do console: o código de GPU do título foi compilado pensando nessa arquitetura. Isso ajuda nas Radeon novas e atrapalha nas antigas.

## Gerações e o que esperar

| Geração | Exemplos | Mesh shaders | Tamanho de onda | ReBAR (SAM) | Upscaling e frame gen | Faixa |
|---|---|---|---|---|---|---|
| GCN 4 (Polaris) | RX 470, RX 550, RX 580 | <i class="i i-nao"></i> (emulados, [R-003](/funciona/r-003-emulacao-mesh)) | só 64 | <i class="i i-nao"></i> | FSR 3 por compute | F0 |
| RDNA 1 | RX 5500, RX 5700 | <i class="i i-nao"></i> | 32 e 64 | depende da placa | FSR 3 | F0–F1 |
| RDNA 2 (igual ao console) | RX 6600, RX 6800 | <i class="i i-ok"></i> | 32 e 64 | <i class="i i-ok"></i> | FSR 3; AFMF no driver | F1 |
| RDNA 3 | RX 7600, RX 7800, RX 7900 | <i class="i i-ok"></i> | 32 e 64 | <i class="i i-ok"></i> | FSR 4 (INT8, pelas tabelas da AMD); AFMF | F1–F2 |
| RDNA 4 | RX 9060, RX 9070 | <i class="i i-ok"></i> | 32 e 64 | <i class="i i-ok"></i> | FSR 4 (FP8); AFMF | F2 |
| APUs Ryzen com gráfico RDNA | Ryzen 6000/7000/8000 | <i class="i i-ok"></i> | 32 e 64 | memória única | FSR 3 | a testar |

<span class="ev t">Terceiros</span> para o que vem dos fabricantes; só a RX 550 foi medida com o GambiarraLauncher.

## O que já medimos (RX 550)

- O título chega ao mundo (quadro 5.663) a ~1 fps, com a cena preta. [Visão geral](/estudos/visao-geral)
- O custo dominante é a camada e a memória separada do PC: sem nenhum shader do jogo, o quadro ainda leva 266–487 ms. [Onde vai o quadro](/estudos/quadro)
- Receitas que funcionaram: R-001 a R-006. [O que funciona](/funciona/)

## Partes do devkit que mais importam para AMD

### FidelityFX (FSR)

O título usa o loader de Xbox do FidelityFX. O header público `ffx_api_xbox.h` (MIT, AMD, no Xbox-GDK-Samples) e o sample `AMD_FSR` mostram o contrato: no PC o equivalente é `amd_fidelityfx_loader_dx12.dll`, e o FSR 3 é escolhido por versão. A proposta é encaminhar o loader do título para o de PC e forçar o FSR 3. Nas RDNA 3/4, o FSR 4 é possível. [4.10](/estudos/cache-fsr-abertura)

### Tamanho de onda e escalarização

O compilador do console otimiza para RDNA 2, que roda ondas de 32 e de 64. Na RX 550 (só 64), juntar dois grupos de 32 numa onda de 64 piorou 2–3×, provavelmente porque valores que eram iguais na onda inteira deixaram de ser. Nas RDNA isso não deve acontecer. <span class="ev s">Suposição</span> Para conferir: comparar o binário traduzido no Radeon GPU Analyzer (registradores e ocupação). [4.8](/estudos/quadro) · H3

### Memória (XMem) e ReBAR

As janelas que espelham a memória do jogo são ~1,9 GB de entrada só-leitura da GPU. Na RX 550, colocá-las na VRAM esbarra na falta de ReBAR. Nas RDNA 2 em diante, com SAM ligado, a Fase 3 (heap `GPU_UPLOAD`) deve funcionar. Em qualquer placa, abrir a seção como heap (`OpenExistingHeapFromFileMapping`) evita a cópia duplicada. [Memória](/estudos/memoria)

### APUs (gráfico integrado)

Numa APU Ryzen, CPU e GPU usam a mesma memória, como no console. A cópia entre RAM e VRAM, que é o maior custo na RX 550, pode ser muito menor ou desaparecer. <span class="ev s">Suposição</span> Ninguém testou ainda.

## O que testar primeiro

| Prioridade | Teste | Placa | Por quê |
|---|---|---|---|
| 1 | Rodar o GambiarraLauncher numa RDNA 2 | RX 6600 ou melhor | Mesma arquitetura do console; mostra o custo da camada sem as faltas da RX 550 |
| 2 | Fase 3 com SAM ligado (`GAMBIARRA_WINDOWS_BAR_MB`) | RDNA 2+ com SAM | Pode cortar a memória compartilhada e as cópias |
| 3 | FSR 3 pelo loader de PC | qualquer | Resolução interna menor com imagem estável |
| 4 | APU Ryzen | Ryzen 6000+ | Memória única, como o console |

## Forks da via AMD

- **GambiarraLauncher** (o nosso, foco do projeto).
- **VIctory-Belobug-AMD** e **Belobug-AMD-a-publier**: de onde vieram o `lightprobe.rs` e outros portes. [5.5](/estudos/motor-referencia)
- **VIctory-7900XTX**: fork para Radeon de topo. [5.4](/estudos/motor-referencia)
