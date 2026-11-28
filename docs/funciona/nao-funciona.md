---
title: Não funciona
---

# ❌ Já testado e descartado

Registrar o que não funciona economiza horas de quem chega. Antes de testar algo, confira aqui. Se você tiver um motivo novo para tentar de novo, abra um estudo na sua pasta.

| O que foi tentado | Resultado | Onde ver |
|---|---|---|
| Cortar efeitos ou shaders do jogo na RX 550 | Quase não muda o quadro: o custo está na camada e na memória | [Onde vai o quadro](/estudos/quadro) |
| Baixar a resolução interna abaixo de 720p | De 720p para 360p os pixels caem a ¼ e o quadro nem pela metade | [Onde vai o quadro](/estudos/quadro) |
| Juntar dois grupos wave32 numa onda de 64 (`GAMBIARRA_MERGE_WAVE32`) | Piorou 2–3× nos gathers | [Onde vai o quadro](/estudos/quadro) |
| Mover as janelas de memória para a VRAM na RX 550 | Bloqueado: a placa não tem Resizable BAR e a VRAM já está cheia | [Memória](/estudos/memoria) |
| Pular passes inteiros (`GAMBIARRA_SKIP_PASSES`) para ganhar fps | A GPU para de responder (TDR); use saída neutra (`GAMBIARRA_NEUTRAL_PASSES`) | [Onde vai o quadro](/estudos/quadro) |
| Culpar a iluminação ou a exposição pela cena preta (`GAMBIARRA_CLAMP_EXPOSURE`, `GAMBIARRA_AMBIENT=0`) | Não muda a imagem: a luz chega sã ao programa de lux | [Cena preta](/estudos/cena-preta) |
| Usar `GAMBIARRA_FORCE_LUX` como correção | Um fator fixo acerta um quadro e erra os outros (1,0 estoura para branco) | [Cena preta](/estudos/cena-preta) |
| Motor de referência: `VICTORY_CARD_COMPARE_EVERY=30` | Ligado ao crash dos ~25 min | [Tracker RTX](/estudos/tracker-rtx) |
| Motor de referência: `VICTORY_FILL_TITLE=1` | Não mudou o quadro na RTX 3060 Ti | [Melhorias do motor](/estudos/melhorias-motor) |
| Motor de referência: `VICTORY_WC_NO_BACK` sem tamanho mínimo | Cutscenes pretas | [Melhorias do motor](/estudos/melhorias-motor) |
