---
title: "Comparação com outro fork"
description: "Comparação de só leitura com outro projeto de compatibilidade."
---

# Comparação com outro fork (Leonida/mandy, GPL-3.0, só leitura)

Comparação de **só leitura** (nunca portado — ver [ADR 0003](/nativo/decisoes))
com outro projeto de compatibilidade, para aprender com as prioridades dele:
(1) copiar dado **no lugar certo do próprio jogo** sem esperar cópias
pendentes resolve boa parte de uma espera de ~90 ms/quadro medida lá; (2)
atualizar só as páginas de memória que **realmente mudaram** (um mapa de bits)
em vez de varrer tudo; (3) a forma "pareada" de tratar wave64 (cada thread da
GPU processa as 2 metades do console ao mesmo tempo, numa wave de 32 só,
sem troca entre elas) — **o próprio fork de origem não usa essa técnica na
água**, por dar imagem errada lá.
