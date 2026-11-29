---
title: "Camada de tradução"
description: "Estudo de arquitetura: como interceptar e traduzir as APIs do console para rodar o jogo no PC."
aside: false
---

# Camada de interceptação e tradução

Estudo de arquitetura da abordagem de **emulação**: em vez de reescrever o jogo, uma camada fica **entre o jogo e o Windows** e traduz cada chamada de API proprietária do Xbox Series para o equivalente de PC (D3D12, entrada, memória). É a via do GambiarraLauncher, ao lado da via [Native](/nativo/) (que troca as APIs por um motor D3D12 de PC de verdade).

::: tip É estudo de arquitetura, não código de produção
As páginas desta seção documentam **o desenho** da camada e trazem código de exemplo para ilustrar cada técnica. Os endereços, hashes e layouts vêm do [mapeamento no Ghidra](/nativo/mapeado). Nada do jogo entra no repositório: só descrições, endereços (RVA) e código nosso.
:::

## O que o jogo espera, e o que o PC oferece

| O jogo (Xbox Series) | O PC (Windows) | Quem resolve |
|---|---|---|
| Identidade do usuário via `XUserLocalId` de 32 bytes | Sem usuário Xbox | [Camada 1: Proxy DLL](/arquitetura/camadas#camada-1-proxy-dll) |
| VTable do D3D12 com slots deslocados (+4 e +2) | VTable padrão do D3D12 | [Camada 2: VTable](/arquitetura/camadas#camada-2-correcao-de-vtable) |
| Memória única CPU e GPU, contígua | Memória separada | [Camada 3: Memória](/arquitetura/camadas#camada-3-memoria-unificada) |
| Entrada por GameInput, validada por usuário | Teclado, mouse, controle | [Camada 4: Entrada](/arquitetura/camadas#camada-4-traducao-de-entrada) |

## Descobertas que sustentam o desenho

Resumo do que o mapeamento já provou; o detalhe completo está em [Arquitetura e mapeamento](/nativo/mapeado).

<div class="cartoes-prob">
  <a class="cprob" href="../nativo/arquitetura/superficie"><i class="i i-camadas"></i><h3>Deslocamento de VTable</h3><p>A lista de comando do D3D12.X ganha +4 slots a partir de 0x100 e +2 em ExecuteIndirect. Chamar pelo slot do PC aponta para a função errada e trava.</p></a>
  <a class="cprob" href="../nativo/arquitetura/memoria"><i class="i i-cpu"></i><h3>Memória única e contígua</h3><p>As áreas C, D e E são um buffer único; a janela da CPU é 0x9e1dac0 e a da GPU 0x9e1dad0. Pools 3 e 4 separam streaming de recursos físicos.</p></a>
  <a class="cprob" href="../nativo/arquitetura/identidade"><i class="i i-cadeado"></i><h3>Porta de usuário</h3><p>Sem um ID de dispositivo associado ao usuário, a UI não aceita entrada mesmo detectando os botões. É a primeira porta a abrir.</p></a>
  <a class="cprob" href="../nativo/arquitetura/shaders"><i class="i i-ferramenta"></i><h3>Mesh shaders nos slots de compute</h3><p>Os mesh shaders usam os slots de root de compute (0x108..0x168). Confundir com operações de compute comuns causa falha silenciosa.</p></a>
</div>

## Nesta seção

<div class="cartoes-prob">
  <a class="cprob" href="./camadas"><i class="i i-camadas"></i><h3>As quatro camadas</h3><p>Proxy DLL, correção de VTable, memória unificada e tradução de entrada, cada uma com o problema, a abordagem e o código de exemplo.</p></a>
  <a class="cprob" href="./verificacao"><i class="i i-escudo"></i><h3>Verificação e validação</h3><p>Conferir o hash antes de aplicar, inspecionar a memória e validar o render com RenderDoc e o debug layer do D3D12.</p></a>
  <a class="cprob" href="./roteiro"><i class="i i-checklist"></i><h3>Ferramentas, roteiro e riscos</h3><p>As ferramentas, o roteiro por fases, os riscos com mitigação e as métricas de sucesso.</p></a>
</div>
