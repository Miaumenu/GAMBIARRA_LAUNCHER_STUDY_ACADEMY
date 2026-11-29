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

## Memória unificada contra memória segmentada

A raiz da maioria dos problemas é esta: o console tem **memória unificada** (CPU e GPU no mesmo espaço de endereços), e o PC tem **memória segmentada** (RAM da CPU e VRAM da GPU, separadas pelo PCIe).

| | Console (origem) | PC (destino) |
|---|---|---|
| Espaço de endereços | Único, CPU e GPU veem o mesmo | RAM e VRAM separadas |
| Cópias entre CPU e GPU | Nenhuma | Explícitas, pelo PCIe |
| Coerência | O sistema garante | A camada precisa sincronizar (barreiras) |
| Ponteiro | Um só, válido nos dois | Dois endereços (CPU e GPU) para o mesmo dado |

A camada finge, para o jogo, um espaço único e contíguo, usando um heap de upload do D3D12 (visível à CPU e à GPU) e barreiras de recurso para sincronizar. É a [Camada 3](/arquitetura/camadas#camada-3-memoria-unificada).

## O que o jogo espera, e o que o PC oferece

| O jogo (Xbox Series) | O PC (Windows) | Quem resolve |
|---|---|---|
| Um usuário conectado, pedido ao runtime por `QueryApiImpl` (`XUserLocalId` de 8 bytes) | Sem usuário Xbox | [Camada 1: Identidade](/arquitetura/camadas#camada-1-identidade-runtime) |
| VTables do D3D12.X com +2 slots (aparelho e fila a partir de `0x70`, lista a partir de `0x1d8`) | VTable padrão do D3D12 | [Camada 2: VTable](/arquitetura/camadas#camada-2-correcao-de-vtable) |
| Memória única CPU e GPU, contígua | Memória separada | [Camada 3: Memória](/arquitetura/camadas#camada-3-memoria-unificada) |
| Entrada por GameInput, validada por usuário | Teclado, mouse, controle | [Camada 4: Entrada](/arquitetura/camadas#camada-4-traducao-de-entrada) |

## Descobertas que sustentam o desenho

Resumo do que o mapeamento já provou; o detalhe completo está em [Arquitetura e mapeamento](/nativo/mapeado).

<div class="cartoes-prob">
  <a class="cprob" href="../nativo/arquitetura/superficie"><i class="i i-camadas"></i><h3>Deslocamento de VTable</h3><p>Aparelho e fila ganham +2 slots a partir de 0x70; a lista, +2 a partir de 0x1d8 (ExecuteIndirect). Chamar pelo slot do PC aponta para a função errada e trava.</p></a>
  <a class="cprob" href="../nativo/arquitetura/memoria"><i class="i i-cpu"></i><h3>Memória única e contígua</h3><p>A área C (~27 MiB) é reescrita todo quadro e lida pela GPU no mesmo endereço. A janela da CPU é 0x9e1dad0 e a reserva da placa 0x9e1dac0. O Pool 4 guarda alvos só-GPU com apelido.</p></a>
  <a class="cprob" href="../nativo/arquitetura/identidade"><i class="i i-cadeado"></i><h3>Porta de usuário</h3><p>O jogo só sai da tela inicial com um usuário conectado. O runtime responde por QueryApiImpl como um console offline com um usuário local.</p></a>
  <a class="cprob" href="../nativo/arquitetura/shaders"><i class="i i-ferramenta"></i><h3>Mesh shaders nos slots de compute</h3><p>Os mesh shaders usam os slots de root de compute (0x108..0x168). Confundir com operações de compute comuns causa falha silenciosa.</p></a>
</div>

## Como as peças se encaixam

```
         O jogo (software de console)
                   │  chama as APIs do console
                   ▼
     ┌─────────────────────────────────┐
     │      Camada de proxy DLLs        │
     │  xgameruntime · GameInput · d3d12│
     │  intercepta · traduz · corrige   │
     └─────────────────────────────────┘
                   │  chama as APIs do Windows
                   ▼
     DirectX 12 · Entrada do Windows · Gerenciador de memória
```

## Nesta seção

<div class="cartoes-prob">
  <a class="cprob" href="./camadas"><i class="i i-camadas"></i><h3>As quatro camadas</h3><p>Proxy DLL, correção de VTable, memória unificada e tradução de entrada, cada uma com o problema, a abordagem e o código de exemplo.</p></a>
  <a class="cprob" href="./dlls"><i class="i i-lista"></i><h3>Mapa de DLLs</h3><p>Quais DLLs do sistema interceptar, por camada e por prioridade, e a estratégia de cada uma.</p></a>
  <a class="cprob" href="./verificacao"><i class="i i-escudo"></i><h3>Verificação e validação</h3><p>Conferir o hash antes de aplicar, inspecionar a memória e validar o render com RenderDoc e o debug layer do D3D12.</p></a>
  <a class="cprob" href="./ambiente"><i class="i i-codigo"></i><h3>Ambiente e técnicas</h3><p>As técnicas (wrapping, forwarding, inline hooking) e como montar o projeto no Visual Studio e no CMake.</p></a>
  <a class="cprob" href="./roteiro"><i class="i i-checklist"></i><h3>Ferramentas, roteiro e riscos</h3><p>As ferramentas, o roteiro por fases com checklist, os riscos, as métricas e a nota de procedência.</p></a>
  <a class="cprob" href="./aprofundamento"><i class="i i-busca"></i><h3>Aprofundamento</h3><p>Três estudos para ir além: mapear APIs por fontes públicas, memória unificada e aliasing, e achar deltas de VTable automaticamente.</p></a>
  <a class="cprob" href="./correcoes"><i class="i i-alerta"></i><h3>Correções do estudo</h3><p>O que os documentos de origem afirmavam errado (ID de 32 bytes, +4 slots, janelas trocadas, DLLs que não existem) e onde está a prova.</p></a>
</div>
