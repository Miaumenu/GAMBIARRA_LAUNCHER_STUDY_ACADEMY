---
title: Visão geral
---

# Visão geral

<div class="col">
  <div class="byline">
    <span><b>Autoria:</b> Claude (IA), a pedido do usuário</span>
    <span><b>Data:</b> 28/11/2026</span>
    <span><b>Base:</b> estudos via AMD rev. 2 e via NVIDIA rev. 1, investigação de 27/11, investigação e pontos de ataque de 28/11, tracker RTX 3060 Ti, pesquisa em fontes públicas</span>
  </div>
  <div class="abstract">
    <strong class="lbl">Resumo</strong>
    Este relatório consolida as medições numa Radeon RX 550 de 2 GB, os testes numa RTX 3060 Ti de 8 GB e a análise de código da via NVIDIA (VIctory-NVIDIA e o fork AconteseNvidia), camadas de compatibilidade que executam o mesmo título de Xbox Series (versão 1.0.2.1) no Windows. Na RX 550, o título passou de travamento no <i>System Init</i> para a abertura em 3D e, com saves avançados, ao mundo (quadro 5.663), a cerca de 1 fps e com a cena preta. Uma escada de cortes mostrou que remover <em>todos</em> os shaders do jogo ainda deixa 266–487 ms por quadro: o custo dominante é a camada e a memória separada do PC, não os efeitos do jogo. Na RTX, o jogo roda a ~14 fps, mas o quadro é a soma quase serial de preparo na CPU (37,9 ms), GPU (25,7 ms) e cópia de volta (17,1 ms), e o processo ocupa 19–20 GB numa máquina de 15,7 GB. A pesquisa em fontes públicas trouxe três achados acionáveis: o D3D12 permite abrir como heap da GPU a própria memória mapeada por seção (<code>OpenExistingHeapFromFileMapping</code>), o que pode eliminar o espelho em upload heaps nas duas placas; o cabeçalho FidelityFX de Xbox é público (MIT) e mostra como redirecionar o FSR do título para o loader de PC; e a biblioteca de pipelines falha porque o blob mapeado deixa de existir ao ser substituído. Material de console sob contrato não entra no projeto: todo código vem de fontes públicas.
  </div>
  <p class="kw"><b>Palavras-chave:</b> camada de compatibilidade; D3D12; mesh shaders; memória unificada; VRAM; tradução DXIL; GCN 4; Ampere; ExecuteIndirect; cache de pipelines; FidelityFX; procedência de fontes.</p>
  <div class="legend">
    <span><b>Nível de evidência:</b></span>
    <span><span class="ev m">Medido</span> no log ou contador</span>
    <span><span class="ev i">Inferido</span> de medições</span>
    <span><span class="ev s">Suposição</span> a testar</span>
    <span><span class="ev t">Terceiros</span> declarado por outros</span>
    <span><span class="ev l">Lido</span> no código-fonte, com arquivo:linha</span>
  </div>
  <div class="legend">
    <span><b>A quem serve:</b></span>
    <span class="side amd">AMD</span><span class="side nv">NVIDIA</span><span class="side both">Ambos</span>
    <span><b>Novo nesta revisão:</b> <span class="new">NOVO</span></span>
  </div>
  <div class="note"><strong>Participe.</strong> O código, as regras e as pautas (🔥 Quente, 🌡️ Morno, ❄️ Frio, 🧊 Gelado) estão em <a href="https://github.com/Miaumenu/GAMBIARRA_LAUNCHER_STUDY_ACADEMY">github.com/Miaumenu/GAMBIARRA_LAUNCHER_STUDY_ACADEMY</a>; veja <a href="https://github.com/Miaumenu/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/blob/main/PAUTAS.md">PAUTAS.md</a> e <a href="https://github.com/Miaumenu/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/tree/main/colaboradores">colaboradores/</a>. Qualquer contribuição é aceita, com qualquer hardware.</div>
  <div class="note key"><strong>O que mudou nesta revisão.</strong> (1) A exposição automática deixou de ser a suspeita principal da cena preta: em gameplay a luminância é normal e o clamp não ajudou (4.9). (2) Achada a causa da tela de Termos travada e mapeado o fluxo até o mundo (4.11). (3) Achada a causa do cache de pipelines de 0 MB (4.12). (4) Pesquisa em repositórios públicos confirmou fontes, licenças e duas APIs novas para o problema de memória (seções 7 e 12). (5) Entram o tracker da RTX 3060 Ti (11), o ecossistema de launchers (5.4) e a decisão de hardware (13). (6) O fork Belobug-AMD-a-publier documenta o programa de luz <code>ComputeLuxCompressionInfo</code>, que passa a ser o suspeito número 1 da cena preta, e traz um sistema de "ports" de memória (5.5). (7) Estudo de melhorias no motor da RTX (11.6): 25,5 ms do quadro são espera por "title memory read", porque um heap de 174 MB é declarado inteiro como escrito pela GPU; o motor já tem um interruptor para isso (<code>VICTORY_FILL_TITLE=1</code>). (8) Causa da cena preta confirmada (4.14): <code>ComputeLuxCompressionInfo</code> emite fator de lux 0 com entradas sãs, provado por medição e por intervenção; a causa de segunda ordem é a view da entrada do lux ligada como buffer cru em vez de textura. (9) Na RTX (11.7): <code>VICTORY_FILL_TITLE=1</code> (S4) não mudou o quadro; quatro variáveis de memória (S5, S5b) baixaram o p90 de 134–407 para 107 ms e dobraram a RAM livre, sem mudar o fps médio, e viraram a nova base.</div>
  </div>
<div class="col">
  </div>

## 1. Introdução {#intro}

<div class="col">
  <p>O título analisado foi compilado para o Xbox Series X|S: código x86-64 para Zen 2, chamadas ao GDK do console (XMem, D3D12.X) e shaders já compilados para a GPU RDNA 2 do console. Para rodá-lo num PC, uma camada de compatibilidade precisa fazer quatro coisas: carregar o executável e resolver os imports do console, traduzir as chamadas gráficas D3D12.X para o D3D12 do PC, traduzir os shaders do console para DXIL e, a parte mais cara, emular uma memória que no console é única e no PC está dividida entre RAM e VRAM.</p>
  <p>Existem duas vias derivadas da mesma base de código. A <b>via NVIDIA</b> (VIctory-NVIDIA e forks) exige GPU RTX e declara 26–30 fps em 1440p com DLSS numa RTX 5070 <span class="ev t">Terceiros</span>; numa RTX 3060 Ti medimos ~14 fps sem DLSS (seção 11). A <b>via AMD</b> deste projeto (GambiarraLauncher) usa uma Radeon RX 550 de 2 GB, abaixo dos requisitos do título em quase todos os eixos. O objetivo é separar limite de hardware de custo de software e mostrar o que cada via pode aproveitar da outra.</p>
  <ol>
    <li><b>Q1.</b> Por que a via NVIDIA roda bem e a via AMD não, se o código de base é o mesmo?</li>
    <li><b>Q2.</b> Onde vai o tempo de um quadro: nos shaders do jogo ou na camada?</li>
    <li><b>Q3.</b> Que componentes de software podem migrar entre as vias?</li>
    <li><b>Q4.</b> Que fontes públicas e que experimentos resolvem as maiores incertezas atuais?</li>
  </ol>
</div>
<div class="col">
  </div>

## 3. Fundamentação: console × PC {#fund}

<div class="col">
  <p>O Series S é uma APU com 10 GB de GDDR6 (8 GB rápidos e 2 GB mais lentos); o Series X tem 16 GB (10 rápidos e 6 mais lentos). CPU e GPU leem e escrevem os mesmos endereços. No PC, cada byte que a GPU lê precisa estar na VRAM ou ser lido da RAM pelo PCIe, e cada byte que a GPU escreve e a CPU lê precisa voltar. A camada descobre o que mudou de cada lado (write-watch, comparação na GPU) e copia. Esse vai-e-volta não existe no console e é o tema central dos resultados.</p>
</div>
<div class="wide">
  <figure>
    <div class="fig">
    <svg viewBox="0 0 860 250" role="img" aria-labelledby="f1t">
      <title id="f1t">Diagrama: memória única no console contra RAM e VRAM separadas no PC</title>
      <text x="20" y="26" font-size="14" font-weight="600">Console (Xbox Series)</text>
      <rect class="box" x="20" y="40" width="360" height="56" rx="4"/>
      <text x="200" y="64" font-size="13" text-anchor="middle">CPU Zen 2  +  GPU RDNA 2  (mesma APU)</text>
      <text x="200" y="84" font-size="12" text-anchor="middle" class="t-muted">um único controlador de memória</text>
      <rect class="box-n" x="20" y="110" width="360" height="56" rx="4"/>
      <text x="200" y="134" font-size="13" text-anchor="middle">GDDR6 unificada: 10 GB (S) / 16 GB (X)</text>
      <text x="200" y="154" font-size="12" text-anchor="middle" class="t-muted">CPU e GPU leem e escrevem os mesmos endereços</text>
      <line class="arrow" x1="200" y1="96" x2="200" y2="108"/>
      <text x="470" y="26" font-size="14" font-weight="600">PC (via AMD, RX 550)</text>
      <rect class="box" x="470" y="40" width="160" height="56" rx="4"/>
      <text x="550" y="64" font-size="13" text-anchor="middle">CPU (código nativo)</text>
      <text x="550" y="84" font-size="12" text-anchor="middle" class="t-muted">Ryzen 7 3700X</text>
      <rect class="box" x="680" y="40" width="160" height="56" rx="4"/>
      <text x="760" y="64" font-size="13" text-anchor="middle">GPU Polaris</text>
      <text x="760" y="84" font-size="12" text-anchor="middle" class="t-muted">RX 550</text>
      <rect class="box" x="470" y="110" width="160" height="56" rx="4"/>
      <text x="550" y="134" font-size="13" text-anchor="middle">RAM 24 GB</text>
      <text x="550" y="154" font-size="12" text-anchor="middle" class="t-muted">espelho + upload heaps</text>
      <rect class="box-a" x="680" y="110" width="160" height="56" rx="4"/>
      <text x="760" y="134" font-size="13" text-anchor="middle">VRAM 2 GB</text>
      <text x="760" y="154" font-size="12" text-anchor="middle" class="t-muted">orçamento ~1,6 GB</text>
      <line class="arrow" x1="550" y1="96" x2="550" y2="108"/>
      <line class="arrow" x1="760" y1="96" x2="760" y2="108"/>
      <line class="arrow" x1="632" y1="138" x2="678" y2="138"/>
      <text x="655" y="190" font-size="12" text-anchor="middle">PCIe 3.0 ×8 ≈ 8 GB/s</text>
      <text x="655" y="208" font-size="12" text-anchor="middle" class="t-muted">write-watch → cópia → GPU → busca de escritas → cópia de volta</text>
      <text x="200" y="208" font-size="12" text-anchor="middle" class="t-muted">sem cópias entre CPU e GPU</text>
    </svg>
    </div>
    <figcaption class="caption"><b>Figura 1.</b> Modelo de memória. O custo medido nas seções 4.4, 4.5 e 11 está nas setas do lado direito, que não existem no console.</figcaption>
  </figure>
  <div class="tbl"><table>
    <thead><tr><th>Recurso que o título usa</th><th>RTX (Turing+)</th><th>Radeon RX 550</th><th>Consequência</th><th>Evidência</th></tr></thead>
    <tbody>
      <tr><td>Mesh shaders (~35% dos shaders; quase toda a geometria)</td><td class="y">Sim</td><td class="x">Não</td><td>RX 550: mundo só aparece com a emulação via compute.</td><td><span class="ev m">Medido</span></td></tr>
      <tr><td>Tamanho de onda</td><td class="p">Só 32</td><td class="p">Só 64</td><td>RX 550: um shader <code>WaveSize(32)</code> recusado e meia onda desperdiçada. RTX: dois shaders wave64 sem tradução (N4). O problema é simétrico.</td><td><span class="ev m">Medido</span></td></tr>
      <tr><td>Rasterização conservadora</td><td class="y">Sim</td><td class="x">Não</td><td>Pipelines recusados; recurso desligado (aproximado).</td><td><span class="ev m">Medido</span></td></tr>
      <tr><td><code>SV_Barycentrics</code> no pixel shader</td><td class="y">Sim</td><td class="x">Não</td><td>~400 draws/quadro descartados.</td><td><span class="ev m">Medido</span></td></tr>
      <tr><td>Shader Model 6.6</td><td class="y">Sim</td><td class="p">Só com Agility SDK</td><td>Runtime do Win10 parava em 6.5 e recusava as flags de root signature <code>0xc00</code>.</td><td><span class="ev m">Medido</span></td></tr>
      <tr><td>Resizable BAR / heap <code>GPU_UPLOAD</code></td><td class="y">Em geral sim</td><td class="x">Não</td><td>Bloqueia a Fase 3 na RX 550 (4.7).</td><td><span class="ev m">Medido</span></td></tr>
      <tr><td>Descritores CBV/SRV/UAV num heap visível</td><td class="p">Tier 3</td><td class="p">Tier 3 (GCN)</td><td>Os headers D3D12 fixam 1.000.000 para tiers 1 e 2; o título pede 1.245.184 (N5).</td><td><span class="ev m">Medido</span></td></tr>
      <tr><td>Memória de vídeo</td><td>8 GB (3060 Ti)</td><td>2 GB</td><td>RX 550: a cena pede ~3 GB. RTX: ~6,1 GB em uso de ~7 GB de orçamento.</td><td><span class="ev m">Medido</span></td></tr>
      <tr><td>Upscaling e geração de quadros</td><td>DLSS + FG; FSR 3</td><td>FSR 3 (compute)</td><td>FSR 4 ML não é esperado em nenhuma das duas (12.2).</td><td><span class="ev i">Inferido</span></td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 2.</b> Recursos exigidos pelo título e cobertura em cada GPU.</p>
</div>
<div class="col">
  </div>
