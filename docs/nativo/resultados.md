---
title: "Resultados medidos"
description: "Os dois números mais fortes: correções do raciocínio nativo aplicadas dentro da emulação."
---

# Resultados medidos

Mesmo antes da troca completa, as correções do raciocínio nativo, aplicadas
dentro da camada de emulação, já deram dois ganhos dramáticos e medidos:

- **5,5–7,4× menos tempo de comando de GPU** só por parar a repetição
  desnecessária de reidratação de ray tracing (de 201–272 ms/quadro para
  35–37 ms/quadro).
- **6,5× menos listas de comando por quadro** (de ~220 para ~34) ao juntá-las
  corretamente, com a ocupação útil da placa subindo de 16–23% para 46–67%.



Estas medições vêm de aplicar as correções do motor nativo **dentro da camada
de emulação ainda ligada** (antes de ela ser substituída por completo) — ou
seja, já provam o ganho real do raciocínio nativo, com dado de verdade.

- **Reidratação de BVH (ray tracing): 5,5–7,4× menos tempo de comandos na GPU.**
  A causa raiz medida: **66,8% de todas as reidratações eram repetições** de
  quadros anteriores (picos de até 99,6–100%) — a camada nunca copiava de volta
  a árvore já desempacotada, então os shaders de reidratação rodavam de novo
  sobre dado que já estava pronto, com laços chegando a 119 ms num único
  disparo. Parar essa repetição sozinha (sem reescrever nenhum shader) derrubou
  o tempo de comando na placa de **201–272 ms/quadro para 35–37 ms/quadro**.
- **Juntar listas de comando: 6,5× menos listas por quadro.** De 217–239 para
  **33–36** listas/quadro; `listas vivas no host` caiu de 1.465 para 333–341;
  a ocupação útil do relógio da placa subiu de 16–23% para **46–67%**. Um bug
  encontrado e corrigido no processo: `OMSetBlendFactor(NULL)` no D3D12 real
  — a especificação oficial da Microsoft define `NULL` como `{0,0,0,0}` no
  D3D12 (era `{1,1,1,1}` no D3D11; o driver da NVIDIA desreferencia sem checar).
