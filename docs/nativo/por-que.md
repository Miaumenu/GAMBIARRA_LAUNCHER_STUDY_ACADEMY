---
title: "Por que nativo"
description: "Emulação e nativo lado a lado: o que muda na memória, nas listas, nas cercas e nos shaders."
---

# Por que nativo

A emulação bateu em muros reais na RX 550 (speckle de textura, tela cinza de
loading, 2 GB de VRAM). O caminho nativo é mais limpo **e já foi mais longe**:
ele renderizou a **primeira imagem certa do jogo de verdade** — o fundo e o
texto **"SELETOR DE CONTA (Y)"** — sem a sobrecarga da emulação de hardware.

| Ponto | Emulação | Nativo |
|---|---|---|
| Memória gráfica | Memória única do console copiada RAM↔VRAM, sombras, janelas, vigia de escrita | Recursos D3D12 nativos: `DEFAULT`/`CreatePlacedResource`/`CreateReservedResource` em VRAM, anéis `GPU_UPLOAD`/`UPLOAD` explícitos, `READBACK` só onde há leitura comprovada |
| Endereço da placa | Igual ao da CPU (como no console) | Endereço próprio (`GetGPUVirtualAddress()` de 64 bits); os remendos traduzem onde o jogo faz aritmética com endereço |
| Cerca (fence) | Valor em RAM movido pela camada | `ID3D12Fence` real do Windows |
| Listas e barreiras | ~210–303 listas/quadro, `UAVBarrier(NULL)` globais, ~30 envios síncronos | Agrupadas no envio, `BarrierGroups` reais, zero envios síncronos |
| Shaders | Tradutor com proteções de emulação de 64 faixas | `crates/shaders` **100% do zero** (decodificador RDNA2 + RI próprios) |

## Como o projeto se corrige

A regra mais importante do projeto — **tudo escrito do zero**, nada portado
de outro código — nasceu de um erro encontrado e corrigido, e o processo se
repetiu outras vezes. Ver [Auditorias e correções](/nativo/auditorias) para a
história completa (inclui um achado sério que voltou a aparecer e foi
corrigido de novo).
