---
title: Onde vai o quadro
---

# Onde vai o quadro

## 4.3 Medições de ritmo e perfil *low*

<div class="col">
</div>
<div class="wide">
  <div class="stats">
    <div class="stat"><div class="k">Draws por quadro</div><div class="v">~280 → ~5.000</div><div class="d">antes / depois da emulação</div></div>
    <div class="stat"><div class="k">Uso da GPU</div><div class="v">24% → 80–96%</div><div class="d">no mundo</div></div>
    <div class="stat"><div class="k">Ritmo no mundo</div><div class="v">0,6–1 fps</div><div class="d">1.010–2.690 ms/quadro</div></div>
    <div class="stat"><div class="k">Mais longe alcançado</div><div class="v">quadro 5.663</div><div class="d">mundo renderizando, com saves</div></div>
  </div>
  <div class="tbl"><table>
    <thead><tr><th>Teste</th><th>Ajustes</th><th>Resultado</th><th>ms/quadro no mundo</th></tr></thead>
    <tbody>
      <tr><td>Antes</td><td>TV 3840×2160 (padrão), textura 1.400 MB</td><td class="y">Estável 270 s</td><td class="n">1.100–1.700</td></tr>
      <tr><td>L1</td><td>TV 1280×720, textura 1.400 MB</td><td class="x"><code>E_OUTOFMEMORY</code> ao fechar uma lista, aos ~260 s (4.030 MB usados para 1.667 de orçamento)</td><td class="n">774–3.150</td></tr>
      <tr><td>L1 + L3</td><td>720p, textura 700 MB, mesh 32 MB</td><td class="y">Estável 300 s; mundo alcançado no quadro 2.041</td><td class="n">1.010–2.690</td></tr>
      <tr><td>P0</td><td>854×480, nada cortado</td><td class="y">Estável 240 s; cena com cor</td><td class="n">1.600–2.100</td></tr>
      <tr><td>P1</td><td>480p, corta sombra, volume, névoa, nuvem, SSR, bloom, DOF, blur, partículas, RT</td><td class="x">TDR ao entrar no mundo</td><td class="n">—</td></tr>
      <tr><td>P2</td><td>480p, corta só volume, névoa, nuvem, bloom, DOF, blur</td><td class="x">TDR no mesmo ponto</td><td class="n">—</td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 5.</b> Perfil low. Pular passes às cegas trava a placa (os passes seguintes leem contagens que o passe cortado deveria escrever); daí o <code>GAMBIARRA_NEUTRAL_PASSES</code>. A resolução interna é fixa em 1080p (<code>dispatch 15×270×1</code>) e só cai com <code>GAMBIARRA_RENDER_SIZE</code>.</p>
</div>
<div class="col">
  </div>

### Outros resultados do perfil low

<div class="col">
  <ul>
    <li><b>Preset.</b> O <code>amd-gcn-no-mesh</code> gravava <code>display_mode = "borderless"</code> na mesma variável que o lado DXGI lê como tamanho; "borderless" não é tamanho, e o título recebia o padrão 3840×2160. O preset ganhou <code>display_size = "LarguraxAltura"</code>, validado na leitura, e hoje grava <code>display_size = "1280x720"</code> e <code>texture_budget_mb = 700</code>. A cena continuou escura em 720p.</li>
    <li><b>Memória que cresce.</b> Na corrida L1 + L3, a VRAM dedicada ficou presa no teto (~1,6 GB) e a memória compartilhada subiu de 1,7 GB para ~11 GB em 4 minutos, estabilizando entre 11,0 e 11,4 GB: padrão de caches que crescem até um teto. Falta uma corrida de 10 min ou mais (H5).</li>
    <li><b>Janela branca.</b> Quando um quadro demorava mais de 5 s, o Windows trocava a janela por um "fantasma" de programa não respondendo. O processo agora desliga isso com <code>DisableProcessWindowsGhosting</code>.</li>
    <li><b>Por que os gathers eram lentos (1080p).</b> VRAM 3.725 MB em uso para 1.590 MB de orçamento (alvos 1.243 MB, cópias de buffers ~4 GB, a maior parte na RAM), com 289 MB de RAM livre. Baixar textura para 200 MB tirou ~760 MB da placa e não acelerou os shaders. A resolução dinâmica não reage: os quatro timestamps de GPU que o título lê dizem que a placa não fez nada, e fingir carga com <code>GAMBIARRA_GPU_LOAD_MS=60</code> não mudou o custo (~1.250 ms). <code>CS_CloudMultiScatteringCache</code> (32×32×2 grupos de 64 threads, três laços de ray marching com 12 amostras) levava ~70–90 ms; <code>CS_Gather_Classified_10</code> (grupos de 8×4 = 32 threads, laço com 31 amostras e 50 acessos a descritores) teve uma chamada de 497 ms. <span class="ev m">Medido</span></li>
  </ul>
  </div>

### Plano de testes da revisão 1: onde cada um parou

<div class="col">
</div>
<div class="wide">
  <div class="tbl dense"><table>
    <thead><tr><th>ID</th><th>Hipótese original</th><th>Estado</th></tr></thead>
    <tbody>
      <tr><td>L1</td><td>Saída 720p reduz GPU e VRAM.</td><td><span class="st rev">mudou</span> A saída não muda a resolução interna; só <code>RENDER_SIZE</code> muda (degrau 1).</td></tr>
      <tr><td>L2</td><td>Segunda execução não perde draws por compilação.</td><td><span class="st sup">causa achada</span> Cache grava 0 MB (4.12).</td></tr>
      <tr><td>L3</td><td>Orçamento de textura menor estabiliza a VRAM.</td><td><span class="st ok">feito</span> 700 MB estabilizou; rende pouco (texturas são 245 MB).</td></tr>
      <tr><td>B1</td><td>A cena preta vem do <code>ambient</code>.</td><td><span class="st no">derrubada</span> <code>AMBIENT=0</code> não muda nada.</td></tr>
      <tr><td>B2</td><td>A cena preta vem da emulação de mesh.</td><td><span class="st open">aberta</span> Comparar com <code>MESH_EMULATION=0</code> em gameplay.</td></tr>
      <tr><td>B3</td><td>Achar o primeiro passe preto.</td><td><span class="st ok">feito</span> O programa que zera a imagem é <code>ComputeLuxCompressionInfo</code> (4.14).</td></tr>
      <tr><td>P1</td><td>Juntar <code>ExecuteIndirect</code> corta CPU.</td><td><span class="st open">aberta</span> Porte do <code>merge.rs</code>.</td></tr>
      <tr><td>P2</td><td>Pacote da thread de envio corta CPU.</td><td><span class="st open">aberta</span></td></tr>
      <tr><td>P3</td><td>Pular vídeos encurta o ciclo.</td><td><span class="st open">aberta</span> Porte do <code>bink.rs</code>.</td></tr>
      <tr><td>E1</td><td>Baricêntricas emuladas recuperam ~400 draws.</td><td><span class="st open">aberta</span> Leitor entrega o canto como atributo.</td></tr>
      <tr><td>D1</td><td>Driver novo muda algum limite.</td><td><span class="st open">aberta</span> (H8).</td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 5b.</b> Uma variável por vez, mesma sequência de teclas e mesma janela de medição; um teste só conta como ganho se melhorar o número <em>e</em> não piorar a imagem.</p>
</div>
<div class="col">
  </div>

## 4.4 Escada de cortes: onde vai o quadro

<div class="col">
  <p>Cada corrida retirou mais uma parte do trabalho e mediu de novo (mesma cena, 300–360 s, BVH desligado).</p>
</div>
<div class="wide">
  <figure>
    <div class="fig">
    <svg viewBox="0 0 720 330" role="img" aria-labelledby="f2t">
      <title id="f2t">Escada de cortes: faixas de ms por quadro e de ms de GPU ocupada por degrau</title>
      <line class="grid" x1="180" y1="30" x2="180" y2="285"/><line class="grid" x1="280" y1="30" x2="280" y2="285"/><line class="grid" x1="380" y1="30" x2="380" y2="285"/><line class="grid" x1="480" y1="30" x2="480" y2="285"/><line class="grid" x1="580" y1="30" x2="580" y2="285"/><line class="grid" x1="680" y1="30" x2="680" y2="285"/>
      <text x="180" y="302" font-size="11" text-anchor="middle" class="t-muted">0</text><text x="280" y="302" font-size="11" text-anchor="middle" class="t-muted">500</text><text x="380" y="302" font-size="11" text-anchor="middle" class="t-muted">1.000</text><text x="480" y="302" font-size="11" text-anchor="middle" class="t-muted">1.500</text><text x="580" y="302" font-size="11" text-anchor="middle" class="t-muted">2.000</text><text x="680" y="302" font-size="11" text-anchor="middle" class="t-muted">2.500</text>
      <text x="430" y="322" font-size="11" text-anchor="middle" class="t-muted">milissegundos por quadro</text>
      <line class="frame" x1="190" y1="16" x2="214" y2="16"/><text x="220" y="20" font-size="12">quadro inteiro</text>
      <line class="gpu" x1="330" y1="16" x2="354" y2="16"/><text x="360" y="20" font-size="12">GPU ocupada</text>
      <circle class="dot-f" cx="472" cy="16" r="4"/><text x="482" y="20" font-size="12">valor típico / único</text>
      <text x="10" y="52" font-size="12" font-weight="600">0 · nada (1080p)</text>
      <circle class="dot-f" cx="619.2" cy="48" r="5"/><text x="628" y="52" font-size="11">2.196</text>
      <circle class="dot-g" cx="510.4" cy="62" r="5"/><text x="519" y="66" font-size="11">1.652</text>
      <text x="10" y="102" font-size="12" font-weight="600">1 · interno 720p</text>
      <circle class="dot-f" cx="488.8" cy="98" r="5"/><text x="498" y="102" font-size="11">1.544</text>
      <circle class="dot-g" cx="340.4" cy="112" r="5"/><text x="349" y="116" font-size="11">802</text>
      <text x="10" y="152" font-size="12" font-weight="600">2 · 360p, textura 200</text>
      <line class="frame" x1="306" y1="148" x2="595" y2="148"/><circle class="dot-f" cx="346" cy="148" r="5"/><text x="603" y="152" font-size="11">630–2.075 (típ. 830)</text>
      <line class="gpu" x1="246" y1="162" x2="294" y2="162"/><text x="302" y="166" font-size="11">330–570</text>
      <text x="10" y="202" font-size="12" font-weight="600">3 · sem compute (CS_)</text>
      <line class="frame" x1="297" y1="198" x2="404.8" y2="198"/><text x="413" y="202" font-size="11">585–1.124</text>
      <line class="gpu" x1="210.8" y1="212" x2="249.8" y2="212"/><text x="258" y="216" font-size="11">154–349</text>
      <text x="10" y="252" font-size="12" font-weight="600">4 · sem shader algum</text>
      <line class="frame" x1="233.2" y1="248" x2="277.4" y2="248"/><text x="286" y="252" font-size="11">266–487</text>
      <line class="gpu" x1="211.6" y1="262" x2="249" y2="262"/><text x="257" y="266" font-size="11">158–345</text>
      <line class="axis" x1="180" y1="285" x2="690" y2="285"/>
    </svg>
    </div>
    <figcaption class="caption"><b>Figura 2.</b> Escada de cortes na RX 550 (28/11/2026). Linhas são faixas observadas; pontos são valores únicos ou típicos. No degrau 4 o jogo não desenha nada e o quadro ainda leva 266–487 ms. <span class="ev m">Medido</span></figcaption>
  </figure>
</div>
<div class="col">
  <div class="note key"><strong>Resultado principal (Q2).</strong> Com tudo ligado em 360p o quadro típico é ~830 ms; sem nenhum shader do jogo, 266–487 ms. Cerca de metade do quadro é a camada sozinha: cópias, comparações na placa ("heap buffers passes" 30–63 ms), aliasing e esperas. Mesmo com shaders a custo zero, o teto desta máquina hoje seria ~3 fps. Baixar de 720p para 360p corta os pixels a ¼ e o quadro nem pela metade.</div>
</div>
<div class="wide">
  <div class="tbl"><table>
    <thead><tr><th>Comando (degrau 2)</th><th>ms/quadro</th><th>Natureza</th></tr></thead>
    <tbody>
      <tr><td>cópias de aliasing (<code>alias copy</code>)</td><td class="n">27</td><td>Da camada: recursos que dividem memória no console</td></tr>
      <tr><td><code>CS_GatherRaymarchedLocalLightsClassified16</code> + <code>15</code></td><td class="n">26 + 7</td><td>Luzes locais com ray marching</td></tr>
      <tr><td><code>MS_VS_Depth</code> (emulado)</td><td class="n">19</td><td>Passada de profundidade</td></tr>
      <tr><td><code>CS_WavePerSplineConstraint_32</code>, <code>CS_SolvePerVertConstraint</code></td><td class="n">13 + 8</td><td>Física de cordas/tecido</td></tr>
      <tr><td><code>CS_UpdateParticles</code></td><td class="n">12</td><td>Partículas</td></tr>
      <tr><td><code>CS_ScreenProbes_TemporalResolve_ReflectiveCaustics</code></td><td class="n">10</td><td>Reflexos</td></tr>
      <tr><td><code>CS_SkyRadianceCache</code> + <code>_Camera_Gather</code></td><td class="n">9 + 7</td><td>Céu</td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 6.</b> Comandos mais caros no degrau 2. Por família: dispatch 107 ms, indiretos 88, mesh emulado 67, aliasing 27, draws 7. Em 1080p a família <code>CS_Gather_Classified_N</code> chegava a 70–500 ms por variante (uma chamada de 497 ms), <code>CS_GatherRaymarchedLocalLightsClassified16</code> ~190 ms e <code>CS_CloudMultiScatteringCache</code> ~90 ms; pular os três gathers mais pesados baixava ~1.050 → ~900 ms e outras variantes assumiam o topo.</p>
</div>
<div class="col">
  </div>

## 4.8 Resultado negativo: juntar dois grupos wave32 numa onda de 64

<div class="col">
  <p><code>GAMBIARRA_MERGE_WAVE32=1</code>: 190 dos 615 programas de compute são candidatos, passam no validador e um teste na placa prova resultado idêntico. No jogo, piorou 2–3×.</p>
</div>
<div class="wide">
  <div class="tbl"><table>
    <thead><tr><th>Medição A/B</th><th>GPU ms base</th><th>GPU ms merge</th><th><code>RaymarchedLocalLights16</code></th></tr></thead>
    <tbody>
      <tr><td>b</td><td class="n">1.008–1.180</td><td class="n">1.103–1.600 (pico 3.190)</td><td class="n">258–369 → 585–716</td></tr>
      <tr><td>c</td><td class="n">904–1.354</td><td class="n">1.167–2.890</td><td class="n">167–309 → 550–984</td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 9.</b> Explicação proposta <span class="ev s">Suposição</span>: com dois tiles por onda, valores que eram uniformes deixam de ser e o driver troca cargas escalares por vetoriais. O flag fica desligado.</p>
</div>
<div class="col">
  </div>
