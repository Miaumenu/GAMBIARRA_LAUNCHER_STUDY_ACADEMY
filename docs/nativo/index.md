---
title: "Native"
description: "Portar o jogo para rodar como jogo de PC, em vez de emular o console."
---

# Native: portar em vez de emular

Esta seção reúne **tudo que já foi mapeado com o Ghidra** do título de Xbox
Series, com o objetivo de rodá-lo como um **jogo de PC nativo** — não um
emulador. É a virada de estratégia: em vez de fingir ser o hardware do console
e copiar a memória única dele entre a RAM e a VRAM (o que a camada de
compatibilidade faz), o código x86-64 do jogo roda direto e **as APIs do
console são substituídas por um motor D3D12 de PC de verdade**.

> **Nada do jogo entra no repositório.** Só publicamos **endereços (RVA relativos
> à base `0x140000000`), hashes, nomes nossos e descrições**. Zero bytes, zero
> código descompilado, zero shaders ou texturas extraídas.

<NativoPainel secao="resumo" />

## Documentação

<NativoPainel secao="paginas" />
