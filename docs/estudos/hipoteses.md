---
title: Hipóteses e validade
---

# Hipóteses e validade

## 6. Discussão e hipóteses {#disc}

### 6.1 Conta de ordem de grandeza

<div class="col">
  <p>A RX 550 tem ~1,2 TFLOPS e 112 GB/s; uma RTX 3060 tem ~13 TFLOPS e 360 GB/s. Os mesmos shaders levariam ~10× mais pela potência, ~2× pela meia onda desperdiçada e mais pela memória fora da placa (PCIe ×8 a ~8 GB/s). Os ~1.000 ms medidos em 1080p são coerentes. Há um limite de capacidade somado a um custo de camada que pode ser reduzido. <span class="ev i">Inferido</span></p>
  </div>

### 6.2 Registro de hipóteses (via AMD e gerais)

<div class="col">
</div>
<div class="wide">
  <div class="tbl"><table>
    <thead><tr><th>ID</th><th>Hipótese</th><th>Status</th><th>Teste que decide</th><th>Lado</th></tr></thead>
    <tbody>
      <tr><td>H1</td><td>O fps baixo na RX 550 é dominado pela camada e pela memória.</td><td><span class="st ok">confirmada</span></td><td>Escada de cortes (Figura 2).</td><td><span class="side both">Ambos</span></td></tr>
      <tr><td>H2</td><td>A cena preta vem da exposição automática.</td><td><span class="st no">derrubada</span></td><td>Em gameplay a luminância é sã, o clamp (commit <code>2853fb4</code>) não curou e o probe mostra exposição ~1,6 na cena preta (4.14).</td><td><span class="side both">Ambos</span></td></tr>
      <tr><td>H3</td><td>O merge wave32→64 piora por perda de escalarização.</td><td><span class="st open">aberta</span></td><td>SGPR/VGPR e ocupação no Radeon GPU Analyzer (M5).</td><td><span class="side amd">AMD</span></td></tr>
      <tr><td>H4</td><td>Os slots <code>0x1c8</code>/<code>0x218</code> criam pipelines a partir de blobs; o crash FSR 4 passa por eles.</td><td><span class="st sup">apoiada</span></td><td>Logar os primeiros bytes de cada bloco e o chamador (M2; N-tabela 20).</td><td><span class="side both">Ambos</span></td></tr>
      <tr><td>H5</td><td>A subida da memória compartilhada é platô, não vazamento.</td><td><span class="st open">aberta</span></td><td>Corrida de 10 min ou mais.</td><td><span class="side amd">AMD</span></td></tr>
      <tr><td>H6</td><td>~1 GB das janelas é sobra da grade de 4 MiB.</td><td><span class="st open">aberta</span></td><td>Janela de 1 MiB, como na S5 da RTX (<code>WINDOW_KB=1024</code>, 11.7); ou H14, que elimina a grade.</td><td><span class="side both">Ambos</span></td></tr>
      <tr><td>H7</td><td>O bit <code>0x20000</code> marca um atributo de GPU relevante.</td><td><span class="st open">aberta</span></td><td>Medir quem escreve e quem lê (M1). O GRDK público não traz <code>xmem.h</code>.</td><td><span class="side both">Ambos</span></td></tr>
      <tr><td>H8</td><td>Driver Adrenalin novo não muda limites de hardware.</td><td><span class="st open">aberta</span></td><td>Atualizar e repetir L1+L3.</td><td><span class="side amd">AMD</span></td></tr>
      <tr><td>H9</td><td>Em Intel, instruções Zen 2 ausentes (<code>CLZERO</code>, <code>MONITORX/MWAITX</code>, <code>RDPRU</code>, SSE4a <code>EXTRQ</code>/<code>INSERTQ</code>) custam exceções e podem alterar timeouts; Ryzen, inclusive X3D, executa a maioria direto (4.13).</td><td><span class="st ok">confirmada</span> (contagem)</td><td>~2,1 mi emulações numa sessão de 40 min na RTX; falta medir o custo.</td><td><span class="side both">Ambos</span></td></tr>
      <tr><td>H10</td><td>Em RTX, o piso da camada é menor, mas não zero.</td><td><span class="st sup">apoiada</span></td><td>GPU do jogo ~38 ms de um quadro de ~71 ms (11.2).</td><td><span class="side nv">NVIDIA</span></td></tr>
      <tr><td>H11 <span class="new">NOVO</span></td><td>Descritores lendo slot nulo explicam a cena preta.</td><td><span class="st sup">converge com H16</span></td><td>Os 261 slots nulos são o mesmo tipo de sintoma da view errada do lux; contar de novo depois da cura.</td><td><span class="side both">Ambos</span></td></tr>
      <tr><td>H12 <span class="new">NOVO</span></td><td>A sequência de teclas corrigida passa dos Termos sem save avançado.</td><td><span class="st sup">apoiada</span></td><td>Corrida com a sequência de 4.11 e captura nos quadros de cada tela.</td><td><span class="side both">Ambos</span></td></tr>
      <tr><td>H13 <span class="new">NOVO</span></td><td>O cache de 0 MB e o device removed vêm do arquivo mapeado substituído.</td><td><span class="st sup">apoiada</span></td><td>Correção de 4.12; segunda execução com ~0 draws sem pipeline e sem device removed.</td><td><span class="side both">Ambos</span></td></tr>
      <tr><td>H15 <span class="new">NOVO</span></td><td>A cena preta vem de um fator de lux zero ou errado gravado por <code>ComputeLuxCompressionInfo</code> no quadro anterior.</td><td><span class="st ok">confirmada</span></td><td>Medição: <code>lux</code> = 0,00000 com entradas sãs; intervenção: <code>FORCE_LUX</code> 0 → preto, 1,0 → branco (4.14).</td><td><span class="side both">Ambos</span></td></tr>
      <tr><td>H16 <span class="new">NOVO</span></td><td>A view do quadro anterior no programa de lux está ligada como buffer cru em vez de textura, e isso também explica parte dos 261 avisos de slot nulo.</td><td><span class="st sup">apoiada</span></td><td>Nota da corrida light-21 do fork e os 261 slots nulos. Falta consertar a view e ver <code>lux</code> &gt; 0 sem <code>FORCE_LUX</code>.</td><td><span class="side both">Ambos</span></td></tr>
      <tr><td>H17 <span class="new">NOVO</span></td><td>O GambiarraLauncher tem o mesmo falso alarme da via NVIDIA: memória que a GPU <em>poderia</em> escrever é tratada como escrita inteira, e a CPU espera a placa ou procura escritas onde não houve nenhuma.</td><td><span class="st open">aberta</span></td><td>Procurar no nosso <code>host.rs</code> o equivalente de <code>late_blocked</code>/<code>blocked_by</code> e medir a espera por motivo; a Fase 1b (0 MB escritos pela GPU nas janelas) sugere que sim.</td><td><span class="side amd">AMD</span></td></tr>
      <tr><td>H14 <span class="new">NOVO</span></td><td>Abrir a seção da memória do jogo como heap (<code>OpenExistingHeapFromFileMapping</code>) elimina o espelho das janelas só-leitura e a cópia delas por quadro.</td><td><span class="st open">aberta</span></td><td>Interruptor novo, só janelas sem escrita da GPU; medir RAM privada, memória compartilhada, "cópias ms" e ms/quadro.</td><td><span class="side both">Ambos</span></td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 15.</b> Hipóteses. As da máquina RTX estão na Tabela 20.</p>
</div>
<div class="col">
  </div>

### 6.3 Ideias da comunidade, avaliadas

<div class="col">
</div>
<div class="wide">
  <div class="tbl"><table>
    <thead><tr><th>Ideia</th><th>Veredito</th><th>O que procede</th></tr></thead>
    <tbody>
      <tr><td>"O Xbox é praticamente vídeo integrado"</td><td class="y">Procede</td><td>É a causa principal do custo da camada. "0,01 µs" é exagero.</td></tr>
      <tr><td>"Compilar o shader na GPU e devolver para a CPU"</td><td class="x">Contradição</td><td>O driver compila na CPU. O que procede é compilar antes e guardar (4.12).</td></tr>
      <tr><td>"Pré-carregar os shaders na VRAM"</td><td class="p">Parcial</td><td>Código é pequeno (268 MB). Pré-compilar ajuda imagem e carregamento, não fps.</td></tr>
      <tr><td>"No loading o shader vai para a placa e para a RAM"</td><td class="y">Procede, trocando shader por dados</td><td>2,4 GB em janelas na RAM, só 278 MB na placa.</td></tr>
      <tr><td>"O que é 3D vai para a GPU, mecânica fica na CPU"</td><td class="y">Procede como regra</td><td>Default / upload / readback por quem escreve e quem lê.</td></tr>
      <tr><td>"DayZ e Arma carregam direto no mapa"</td><td class="y">Procede</td><td>Compilam sob demanda e travam durante o jogo.</td></tr>
      <tr><td>"Jogos de PC com launcher próprio guardam shaders"; "outro cliente processa mais na CPU"</td><td class="p">Não verificável</td><td>Jogos de PC guardam pipelines em cache de disco.</td></tr>
      <tr><td>PDF "VIctory AI Adaptive Engine"</td><td class="p">Parcial</td><td>Medir p95/p99 e reverter ajustes ruins procede; IA para parâmetros não ataca arquitetura de memória.</td></tr>
      <tr><td>"O processador do Xbox não é o mesmo de um PC"</td><td class="p">Procede em parte</td><td>Poucas instruções diferem (H9). A memória do Series X não é "50-50".</td></tr>
      <tr><td>"Usar o GDKX do console para responder as dúvidas"</td><td class="x">Não usar</td><td>Proprietário e sob contrato. Cada dúvida tem caminho público (seções 7 e 12).</td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 16.</b> Vereditos sobre as ideias da conversa.</p>
</div>
<div class="col">
  </div>

### 6.4 O que já está provado que não vale a pena

<div class="col">
  <ul>
    <li>Cortar efeitos ou shaders do jogo na RX 550: o custo não está neles (4.4).</li>
    <li>Baixar a resolução abaixo de 720p: o custo não é por pixel (4.4).</li>
    <li>Juntar grupos wave32→64 nesta placa (4.8).</li>
    <li>Mover janelas para a VRAM nesta placa: sem ReBAR e sem espaço (4.7). O heap sobre a seção (H14) é outro caminho.</li>
    <li>Culpar a iluminação ou a exposição pela cena preta: a luz chega sã até a entrada do programa de lux (4.14).</li>
    <li>Tratar <code>GAMBIARRA_FORCE_LUX</code> como correção: um fator fixo acerta um quadro e erra os outros (4.14).</li>
    <li>Na RTX: <code>VICTORY_CARD_COMPARE_EVERY=30</code> (P14) ligado ao crash dos ~25 min; VRAM para texturas a 90% (caiu aos 12 min).</li>
    <li>Na RTX: cortar resolução, textura ou geometria para ganhar fps. A média do quadro é limitada pela espera da camada (11.6), não pelo trabalho gráfico.</li>
    <li><code>VICTORY_WC_NO_BACK</code> sem tamanho mínimo: o próprio motor registra cutscenes pretas assim (<code>shadow.rs:2139-2179</code>). Vale como aviso para a nossa Fase 2 (<code>GAMBIARRA_WC_KEEPS</code>).</li>
  </ul>
</div>
<div class="col">
  </div>

## 9. Ameaças à validade {#validade}

<div class="col">
  <ul>
    <li><b>Duas máquinas, um driver cada.</b> RX 550 com driver de 2022; RTX 3060 Ti com driver 32.0.16.1088. Radeon RDNA 2/3 não foram medidas.</li>
    <li><b>Cena.</b> A maior parte das medições é da abertura; o gameplay foi alcançado poucas vezes na RX 550.</li>
    <li><b>Instrumentação perturba</b> e as faixas têm grande variância.</li>
    <li><b>Imagem não validada.</b> A cena de gameplay ainda sai preta na RX 550; rasterização conservadora desligada e baricêntricas ausentes mudam alguns passes mesmo depois que a cena aparecer.</li>
    <li><b>Anel da emulação de mesh.</b> O buffer de saída é um anel sem cerca entre listas; uma volta completa dentro do mesmo quadro depende das barreiras para não sobrescrever dados ainda lidos.</li>
    <li><b>Motores diferentes.</b> RX 550 roda o GambiarraLauncher; RTX roda o AconteseNvidia 0.2.4. Conclusões comuns valem para o desenho compartilhado, não para cada detalhe.</li>
    <li><b>Estado do código.</b> As ferramentas de 28/11 (Tabela A1) estão em <code>origin/main</code>; o trabalho de emulação de mesh, Agility e memclass estava só no disco nas datas dos estudos anteriores e precisa ser conferido no histórico.</li>
    <li><b>Pesquisa.</b> Feita em clones de 28/11/2026 sem compilar nada; as propostas que dependem de APIs (H14, 4.10, 4.12) não foram testadas.</li>
    <li><b>Fontes públicas descrevem o PC, não o console.</b> O lado console depende de observação do título.</li>
  </ul>
  </div>
<div class="col">
  </div>
