---
title: Cena preta e fator de lux
---

# Cena preta e fator de lux

## 4.9 Cena preta: a exposição deixou de ser a suspeita principal

<div class="col">
  <p><b>Antes (abertura, menus, carregamento).</b> Com <code>GAMBIARRA_WALLS_TRACE=1</code>, os read-backs do medidor de luminância chegavam ao título com média ~25–85 e picos ~8.800–9.000. A hipótese "iluminação zerada" caiu: a luz existe. A exposição automática virou suspeita principal. <span class="ev m">Medido</span></p>
  <p><b>Depois (gameplay real, com save avançado).</b> O usuário confirmou ao vivo a cena preta ("nenhum veículo aparece, tudo preto"). Em gameplay, os read-backs de luminância e exposição estão normais (~0,06–1,9), e <code>GAMBIARRA_CLAMP_EXPOSURE=10</code> não tornou a cena visível. Os ~8.800 eram de uma fase específica (menus/carregamento). As telas pretas de execuções anteriores com o save avançado já eram gameplay. <span class="ev m">Medido</span></p>
  <p>Suspeitos, em ordem:</p>
  <ol>
    <li><b>Fator de lux do quadro anterior (<code>ComputeLuxCompressionInfo</code>).</b> Segundo o fork Belobug-AMD-a-publier (5.5), esse programa do título roda no fim do quadro, lê a faixa de luminância da cena (entrada 5×1) e grava 16 bytes (fator e 1/fator) que multiplicam <em>toda</em> a luz do quadro seguinte. Se o fator sai zero ou errado, a cena inteira fica preta mesmo com luminância medida sã, que é exatamente o que vimos. O mesmo fork registra que, sem o tratamento deles, uma corrida perdeu o dispositivo no passe seguinte "com uma view do quadro anterior ligada como raw buffer onde a forma normal é textura". O <code>PS_CalculateExposure</code> só move a exposição entre um mínimo e um máximo do título (ambos −5,5 nos quadros gravados, ou seja, exposição fixa), o que explica por que o clamp não mudou nada. <span class="ev t">Terceiros</span> · relação com o nosso caso <span class="ev i">Inferido</span></li>
    <li><b>Descritores lendo slot nulo.</b> O log tem 261 avisos desse tipo. Na RTX, o título pede 1.245.184 vistas para um heap de 1.000.000 e as que passam do limite leem slot nulo (N5): textura preta. Os headers D3D12 fixam 1.000.000 para os tiers 1 e 2; no tier 3 o limite depende do driver. Checar o tier e o limite real nas duas placas e cruzar os avisos com os passes que saem pretos. <span class="ev i">Inferido</span></li>
    <li><b>Composite / FSR.</b> O upscaler de console é recusado (4.10) e participa do composite final. Dumpar entrada e saída de <code>PS_Composite</code>. <span class="ev s">Suposição</span></li>
    <li><b>Exposição</b>, agora co-suspeita. <span class="ev s">Suposição</span></li>
  </ol>
  <p>Os suspeitos 1 e 2 podem ser o mesmo defeito: uma view com o formato errado (buffer cru no lugar de textura) é um descritor que o shader não consegue ler, como os 261 avisos de slot nulo.</p>
  <div class="note key"><strong>Estado atual <span class="new">NOVO</span>.</strong> O suspeito 1 foi confirmado (4.14). Com o <code>lightprobe.rs</code> portado, a saída de <code>ComputeLuxCompressionInfo</code> é 0,00000 em todos os quadros da cena preta, com luminância e exposição sãs; forçar o fator com <code>GAMBIARRA_FORCE_LUX</code> leva a cena de preto a branco. A exposição está descartada (o clamp do commit <code>2853fb4</code> não curou). Falta a cura: ligar a entrada do lux como textura. <span class="ev m">Medido</span></div>
  <p><b>Método usado:</b> portar o <code>lightprobe.rs</code> do fork (5.5) e rodar na cena preta, instrumentando por código, sem corridas cegas. A cena HDR é escrita por compute/UAV, que o <code>GAMBIARRA_DUMP_TARGETS</code> (só RTV) não pega: falta um dump de entrada e saída por nome de passe e uma contagem de leituras de slot nulo por passe.</p>
  <p>Fatores que podem diferir do console mesmo com a cena visível: rasterização conservadora desligada, ~400 draws com <code>SV_Barycentrics</code> descartados (emuláveis no leitor entregando (1,0,0), (0,1,0), (0,0,1) por canto), draws sem pipeline compilado e o fallback <code>ambient.rs</code> com o BVH desligado.</p>
  </div>

## 4.14 A cutscene preta e o fator de lux: diagnóstico

<div class="col">
  <p>A camada iniciava o título e chegava ao gameplay, mas uma cutscene ficava toda preta enquanto a simulação rodava (áudio e HUD presentes, imagem a zero). Esta seção reconstrói o caminho da observação "tela preta a 0–1 fps" até a causa, separando o que é prova do que é hipótese.</p>
  </div>

### Por que o problema é difícil

<div class="col">
  <ul>
    <li>A camada não é um emulador: intercepta os pacotes de comando D3D12.X que o título grava e os reexecuta no D3D12 do host; os endereços de GPU do título são endereços de CPU, porque a memória do console é unificada. Não há um "print" trivial da cena: um quadro preto pode nascer em qualquer um de milhares de passes traduzidos.</li>
    <li>A RX 550 é limitada de propósito (sem mesh shaders, wave64, sem ReBAR, 2 GB); qualquer explicação tem de sobreviver a isso.</li>
    <li>A cena roda a menos de 1 fps (~1,0–2,7 s por quadro). Um instrumento que só despeja os dados no fim é inútil: o processo costuma ser encerrado antes.</li>
  </ul>
  </div>

### Método: três hipóteses

<div class="col">
  <ol>
    <li><b>A. Auto-exposição (descartada).</b> Luminância alta nos menus (~8.800 em alguns traços) e sã no gameplay (~1,9); o clamp de exposição (<code>CLAMP_EXPOSURE</code>, commit <code>2853fb4</code>) não curou o preto.</li>
    <li><b>B. Slot de descritor nulo / view errada (converge com C).</b> 261 slots nulos recorrentes no log: padrão de view com formato ou ligação errada.</li>
    <li><b>C. Fator de compressão de lux (confirmada).</b> O fork apontou <code>ComputeLuxCompressionInfo</code>, que produz um fator que multiplica toda a luz do quadro seguinte. Se ele sai 0, a cena fica preta mesmo com exposição e luminância sãs.</li>
  </ol>
  <p><b>Princípio:</b> "a cena está preta" tem muitas causas; "a luz medida está sã <em>e mesmo assim</em> a cena está preta" elimina quase todas e aponta para um multiplicador aplicado depois da medição. O fator de lux é esse multiplicador.</p>
  </div>

### O instrumento: *light probe*

<div class="col">
  <p>Um compute shader mínimo copia as entradas e saídas dos programas de exposição e lux para um anel na GPU; a CPU lê esse anel alguns quadros depois e grava uma linha por quadro num CSV. Ele não altera a cena (só lê os buffers que o título já produz); é assíncrono, para não sincronizar CPU e GPU a cada quadro; e esvazia a cada registro, não a cada 64, porque a cena roda a ~1 fps. Constantes do porte: <code>RECORD=64</code>, <code>RING=64</code>, <code>LAG=16</code>.</p>
</div>
<div class="wide">
  <div class="tbl dense"><table>
    <thead><tr><th>Grupo</th><th>Colunas</th><th>Significado</th></tr></thead>
    <tbody>
      <tr><td>Tempo</td><td><code>frame</code>, <code>ms</code></td><td>Número do quadro e ms desde o início</td></tr>
      <tr><td>Luminância média</td><td><code>avg0..avg3</code></td><td>Média da luminância da cena (alvo 1×1)</td></tr>
      <tr><td>Exposição anterior</td><td><code>exp</code>, <code>logexp</code>, <code>target</code>, <code>exp3</code></td><td>Exposição do quadro anterior, seu log e o alvo</td></tr>
      <tr><td><b>Fator de lux (saída)</b></td><td><code>lux</code>, <code>luxinv</code>, <code>lux2</code>, <code>lux3</code></td><td>O fator que multiplica a luz do próximo quadro (<code>lux</code> = fator, <code>luxinv</code> = 1/fator)</td></tr>
      <tr><td>Lux (entrada)</td><td><code>in0..in3</code></td><td>A faixa de luminância que entra no programa de lux</td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 5c.</b> Colunas do CSV do <i>light probe</i>, como no diagnóstico de origem. A leitura decisiva é o par entrada de lux sã e saída igual a 0.</p>
  <div class="tbl"><table>
    <thead><tr><th>Sinal</th><th>Valor observado</th><th>Leitura</th></tr></thead>
    <tbody>
      <tr><td><code>avg_lum</code> (luminância média)</td><td class="n">~0,19</td><td class="y">sã: há luz na cena</td></tr>
      <tr><td><code>exp</code> (exposição anterior)</td><td class="n">~1,6</td><td class="y">sã: a exposição não fechou</td></tr>
      <tr><td><code>lux_in</code> (entrada do programa de lux)</td><td class="n">~0,068 … 1,0</td><td class="y">sã: entrada válida</td></tr>
      <tr><td><b><code>lux</code> (fator de saída)</b></td><td class="n"><b>0,00000</b></td><td class="x">degenerado: multiplicador zero</td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 5d.</b> Prova 1, medição: probe ligado na cutscene preta, janela de ~38 quadros capturados, os mesmos valores em todos os quadros. A luz é medida corretamente até a entrada do programa de lux, e o programa emite 0. <span class="ev m">Medido</span></p>
  <div class="tbl"><table>
    <thead><tr><th><code>GAMBIARRA_FORCE_LUX</code></th><th>Resultado na tela</th><th>Leitura</th></tr></thead>
    <tbody>
      <tr><td>desligado</td><td class="x">preto</td><td>O título emite fator 0</td></tr>
      <tr><td><code>1.0</code></td><td>branco (superexposto)</td><td>Multiplicar por 1,0 não comprime nada e a cena estoura</td></tr>
      <tr><td><code>0.05</code></td><td class="p">imagem intermediária (em teste)</td><td>Brilho entre preto e branco</td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 5e.</b> Prova 2, intervenção: a saída do programa de lux passa a ser sobrescrita por uma constante, e nada mais muda entre as corridas. O brilho responde ao fator de forma monotônica: o fator de lux é a variável de controle do brilho, e o preto é o seu valor 0. O branco com 1,0 vem da faixa HDR antes da compressão (valores &gt; 1,0): o fator correto é menor que 1 e varia por quadro. <span class="ev m">Medido</span></p>
</div>
<div class="col">
  <p><b>Contexto de desempenho na mesma corrida:</b> de ~46 ms por quadro (telas simples, 3 draws) a ~1,0–1,4 s (cena cheia, ~3.400 draws), com o grosso em cópias e GPU, coerente com 4.4. Esses números não afetam a prova.</p>
  </div>

### Procedência: o fork

<div class="col">
  <ul>
    <li><b>Fork:</b> <code>VIctory-Belobug-AMD-a-publier</code>, cópia local. Cadeia: VIctory → VIctory-Belobug-AMD (via AMD) → GambiarraLauncher; os crates mudam de <code>victory-*</code> para <code>gambiarra-*</code>. GPL-3.0.</li>
    <li><b>Módulo lido:</b> <code>crates/victory-gpu/src/lightprobe.rs</code> (12.669 bytes), lido como referência e não executado.</li>
    <li><b>O que o cabeçalho dele diz:</b> <code>PS_CalculateExposure</code> (um alvo 1×1 por quadro) "moves the exposure toward a target … within a least and a greatest the title sets (both -5.5 in the two recorded frames: a fixed exposure)"; <code>ComputeLuxCompressionInfo</code> (um grupo, no fim do quadro) "turns the scene's luminance range (5×1, first texel) into the factor every lighting program of the next frame scales light by (16 bytes of title memory: factor, 1/factor, …)".</li>
    <li><b>A nota crítica (linhas 44–46, comentário de <code>lux_on()</code>):</b> "The lux program is looked at too (<code>VICTORY_LIGHT_PROBE_LUX=1</code>; off: run light-21 lost the device in the pass after it, with a view of the frame before bound as a raw buffer where the plain form has a texture)." Ou seja: a entrada do programa de lux está com o formato de descritor errado, buffer cru no lugar de textura, e um descritor assim faz o shader ler dados sem sentido e produzir 0.</li>
    <li><b>Corroboração no fork:</b> <code>crates/victory-gpu/src/host.rs</code> descreve "raw buffer view" e perdas de dispositivo ("lost the device … Both losses of 2026-11-25 were reads in memory given back"); <code>indirect.rs</code> marca "DEVICE LOST". A família do defeito é descritor ou view com formato ou vida errada, não cálculo de iluminação. <span class="ev t">Terceiros</span></li>
  </ul>
  </div>

### O porte no GambiarraLauncher

<div class="col">
  <ul>
    <li><b><code>gpu/src/lightprobe.rs</code> (novo):</b> detecta o papel do programa pelo nome no container (<code>role()</code>: <code>PS_CalculateExposure</code> → <code>Exposure</code>; <code>ComputeLuxCompressionInfo</code> → <code>Lux</code>). Diferenças para o fork: <code>host::compile</code> devolve <code>Vec&lt;u8&gt;</code>, então a assinatura raiz é criada com <code>CreateRootSignature(0, &amp;code)</code>; flush por quadro; e <code>GAMBIARRA_FORCE_LUX=&lt;float&gt;</code>, que, quando maior que 0, faz o shader de lux gravar <code>float4(v, 1/v, v, 1/v)</code>, com <code>probing()</code> valendo <code>on() || force_lux().is_some()</code>.</li>
    <li><b><code>lib.rs</code>:</b> <code>#[cfg(all(windows, feature = "diagnostics"))] mod lightprobe;</code></li>
    <li><b><code>pipeline.rs</code>:</b> campo <code>probe: Option&lt;crate::lightprobe::Role&gt;</code> no <code>Shader</code>, preenchido por <code>crate::lightprobe::role(bytes)</code>.</li>
    <li><b><code>draw.rs</code>:</b> ganchos no <code>dispatch</code> (lux, compute) e em <code>draw</code>/<code>draw_indexed</code> (exposição).</li>
    <li>Regra de porte seguida: cabeçalho com arquivo e autor de origem, <code>VICTORY_</code> → <code>GAMBIARRA_</code>, GPL-3.0, política do <code>xtask</code>.</li>
  </ul>
  </div>

### Por que a constante não é a cura

<div class="col">
  <p>O fator correto é calculado por quadro a partir da faixa de luminância da cena e muda com dia e noite, interior e exterior, explosões. Uma constante acerta um quadro e erra os outros: 1,0 estoura, e 0,05 parece certo numa cena e errado noutra. A cura é ligar a entrada de <code>ComputeLuxCompressionInfo</code> como textura com o formato certo; aí o próprio programa calcula o fator. <code>GAMBIARRA_FORCE_LUX</code> fica como diagnóstico e como muleta temporária para capturar imagens.</p>
  <ol>
    <li>Localizar, na preparação do <code>dispatch</code> do programa de lux, onde a view de entrada é montada (candidata: a mesma rotina que gera os 261 slots nulos).</li>
    <li>Trocar a view de buffer cru para SRV de textura com o formato que o programa espera (faixa de luminância 5×1).</li>
    <li>Rodar o probe sem <code>GAMBIARRA_FORCE_LUX</code> e verificar que <code>lux</code> fica maior que 0 e varia por quadro, com a cena no brilho certo.</li>
  </ol>
  </div>

### Reprodução

<div class="col">
<pre>cargo build --profile diag -p gambiarra-cli --features diagnostics
$env:GAMBIARRA_LIGHT_PROBE = "C:\caminho\lux.csv"   # liga o probe e grava o CSV
$env:GAMBIARRA_FORCE_LUX   = "0.05"                  # só para diagnóstico
$env:GAMBIARRA_KEYS = "30:Enter,40:Enter,55:Enter,70:Enter,90:Enter,110:Enter"
.\target\diag\gambiarra-cli.exe run "...\game_scarlett_master.exe" --execute --unimplemented zero</pre>
  <p><b>Diagnóstico positivo do defeito:</b> <code>lux = 0</code> com <code>avg_lum</code>, <code>exp</code> e <code>lux_in</code> sãos. <b>Sinal de cura:</b> <code>lux &gt; 0</code> e variando por quadro, sem <code>GAMBIARRA_FORCE_LUX</code>.</p>
  <div class="note nv"><strong>Para a via NVIDIA.</strong> O fork tem o equivalente <code>VICTORY_LIGHT_PROBE_LUX</code>. Rodar o probe numa cutscene na RTX diz se o mesmo defeito de view existe lá, ou se o hardware e o driver toleram a ligação errada. <span class="ev s">Suposição</span></div>
</div>
<div class="col">
  </div>
