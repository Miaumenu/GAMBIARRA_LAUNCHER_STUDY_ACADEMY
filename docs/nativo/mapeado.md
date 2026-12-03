---
title: "Arquitetura e mapeamento"
description: "Tudo o que a engenharia reversa já estabeleceu sobre o executável, por tema."
---

# Arquitetura e mapeamento

Lista do que a engenharia reversa já estabeleceu sobre
`game_scarlett_master.exe` (versão **1.0.2.1**). Todos os endereços são **RVA
relativos à base `0x140000000`**. Nenhum byte ou código descompilado do jogo
está aqui — só endereços, hashes, contagens e descrições nossas.

<NativoPainel secao="numeros" />

## Por tema

<div class="cartoes-prob">
  <a class="cprob" href="./arquitetura/identidade"><i class="i i-arquivo"></i><h3>Identidade e imports</h3><p>Executável, imports, TLS e DLLs próprias do título.</p></a>
  <a class="cprob" href="./arquitetura/superficie"><i class="i i-camadas"></i><h3>Superfície D3D12.X</h3><p>Exportações, vtables, duas camadas de lista, apresentação e bugs de ABI.</p></a>
  <a class="cprob" href="./arquitetura/memoria"><i class="i i-cpu"></i><h3>Modelo de memória</h3><p>Pools, mapeamento nativo, invariantes e tipos de memória declarados.</p></a>
  <a class="cprob" href="./arquitetura/remendos"><i class="i i-ferramenta"></i><h3>Os três remendos</h3><p>Os três pontos do executável que assumem a memória única do console.</p></a>
  <a class="cprob" href="./arquitetura/shaders"><i class="i i-camadas"></i><h3>Shaders</h3><p>Contagens, hashes e a causa exata dos shaders wave64 recusados.</p></a>
  <a class="cprob" href="./arquitetura/formatos"><i class="i i-arquivo"></i><h3>Formatos</h3><p>Texturas, compressão, áudio, conversões e a conclusão sobre BCPack.</p></a>
  <a class="cprob" href="./arquitetura/raytracing"><i class="i i-medidor"></i><h3>Ray tracing e BVH</h3><p>Cadeia de construção, BLAS estáticas e travessia atual.</p></a>
  <a class="cprob" href="./arquitetura/executavel"><i class="i i-cpu"></i><h3>O executável por dentro</h3><p>Threads, pools de memória por console e leitura de configuração.</p></a>
  <a class="cprob" href="./arquitetura/comparacao"><i class="i i-balanca"></i><h3>Comparação com outro fork</h3><p>Comparação de só leitura com outro projeto de compatibilidade.</p></a>
</div>
