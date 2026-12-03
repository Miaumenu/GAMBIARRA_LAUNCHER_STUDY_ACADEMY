---
title: Melhorias do motor e redução de RAM
---

# Melhorias do motor e redução de RAM

## 11.6 Estudo de melhorias no motor (AconteseNvidia 0.2.4)

<div class="col">
  <p>Base: sessões S1–S3 e as 20 anteriores, mais leitura do código-fonte do motor (<code>AconteseNvidia-0.2.4/crates</code>; caminhos abaixo relativos a essa pasta). Níveis: <span class="ev m">Medido</span> <span class="ev l">Lido</span> <span class="ev i">Inferido</span> <span class="ev s">Suposição</span>.</p>
  <div class="note key"><strong>Resumo.</strong> O quadro fica em ~67–71 ms (~15 fps) em todas as sessões, com duas causas separadas.
    <ol>
      <li><b>Média: a CPU espera a placa por memória que ela acha que a placa pode estar escrevendo.</b> A espera da thread de envio passa de 27 ms por quadro; 25,5 ms são do motivo "title memory read" e só 2,4 ms de fence <span class="ev m">Medido</span>. O jogo mantém um anel de constantes num heap de 174 MB que o motor declara escrito pela GPU <em>inteiro</em>, porque uma <i>root view</i> não tem tamanho. Cada preenchimento de 480 bytes nesse heap espera todas as submissões em voo, e CPU e GPU se revezam em vez de trabalhar juntas (<code>victory-gpu/src/host.rs:3003-3027</code>, <code>:5985-6002</code>) <span class="ev l">Lido</span>. O motor já tem um interruptor para isso, desligado por padrão: <code>VICTORY_FILL_TITLE=1</code>.</li>
      <li><b>Picos: paginação.</b> O motor fica com 18,6–19,9 GB privados numa máquina de 15,7 GB; todos os picos da S3 coincidiram com paginação alta, e tradução de shader sozinha não gerou nenhum <span class="ev m">Medido</span>. O código mostra ~3–5 GB recuperáveis sem tocar no jogo <span class="ev i">Inferido</span>.</li>
    </ol>
    Os interruptores já testados (<code>ASYNC_SUBMIT</code>, <code>SYNC_FINE</code>) não passam por esse caminho, o que explica a S2 sem efeito (<code>queue/behind.rs:753-762</code>, <code>descriptor.rs:713</code>) <span class="ev l">Lido</span>.</div>
  </div>

### Para onde vai o quadro (S3, abertura)

<div class="col">
</div>
<div class="wide">
  <div class="tbl dense"><table>
    <thead><tr><th>Medida (por quadro)</th><th>Valor</th><th>Origem</th></tr></thead>
    <tbody>
      <tr><td>Quadro mediano</td><td class="n">67,1 ms</td><td>linha de fps</td></tr>
      <tr><td>CPU preparando</td><td class="n">26,1 ms</td><td>linha de fps</td></tr>
      <tr><td>CPU esperando a placa ("on the GPU")</td><td class="n">34,0 ms</td><td>linha de fps</td></tr>
      <tr><td>Cópia de volta (thread do relay, em paralelo)</td><td class="n">15,1 ms</td><td>linha de fps</td></tr>
      <tr><td>Thread de envio parada esperando a placa</td><td class="n">27,9 ms</td><td>"the card's clock per frame"</td></tr>
      <tr><td>… por "title memory read"</td><td class="n"><b>25,5 ms</b></td><td>"waiting for the card in settles, by what settled"</td></tr>
      <tr><td>… por "blocking fence wait"</td><td class="n">2,4 ms</td><td>idem</td></tr>
      <tr><td>Relay: esperou a placa sem nada para pousar</td><td class="n">32,9 ms</td><td>"the relay per frame"</td></tr>
      <tr><td>Placa "88% ocupada"</td><td>fila não vazia, não tempo de cálculo</td><td><code>host.rs:705-742</code> <span class="ev l">Lido</span></td></tr>
      <tr><td>Trabalho de GPU do jogo (corrida D2)</td><td class="n">37,9 ms</td><td>"the card's time by command"</td></tr>
      <tr><td>Trabalho de GPU da própria camada</td><td>não medido; estimado em ~5–10 ms de cópias e comparações + vazios entre ~40 submissões</td><td><code>copystat.rs:1314-1317</code> diz que essas listas ficam fora da conta <span class="ev l">Lido</span>; estimativa <span class="ev i">Inferido</span></td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 21b.</b> A placa precisa de ~38 ms para o jogo; a camada acrescenta vazios e passes próprios; a CPU espera ~26 ms por um motivo que, na maior parte, é um falso alarme de escrita da GPU.</p>
  <div class="tbl dense"><table>
    <thead><tr><th>#</th><th>Achado</th><th>Onde</th><th>Nível</th></tr></thead>
    <tbody>
      <tr><td>C1</td><td>Antes de preparar uma submissão, o motor espera as submissões em voo cujas escritas declaradas cobrem a memória que vai ler. No relay 2 espera só essas, mas o heap de 174 MB é declarado escrito inteiro, então na prática espera quase tudo.</td><td><code>host.rs:2992-3001</code> (<code>late_blocked</code>), <code>:5985-6002</code>, <code>:2685-2697</code> (<code>relay_exact</code>)</td><td><span class="ev l">Lido</span></td></tr>
      <tr><td>C2</td><td><code>VICTORY_FILL_TITLE=1</code> deixa seguir sem esperar um preenchimento pequeno (≤ 64 KiB) quando o próprio jogo escreveu aquela memória desde que a entregou, ou quando nenhum shader escreveu ali nos últimos 600 quadros. Comentário do autor: "some 30 ms of a 130 ms frame". Risco declarado: ler uma constante antiga se um shader de fato escreveu ali.</td><td><code>host.rs:3003-3027</code></td><td><span class="ev l">Lido</span></td></tr>
      <tr><td>C3</td><td>Espera bloqueante de fence do jogo: sem evento, o motor assenta todas as submissões em voo e segura a trava de submissão. 2,4 ms/quadro nesta cena.</td><td><code>fence.rs:106-117</code>, <code>host.rs:3483-3499</code></td><td><span class="ev l">Lido</span> <span class="ev m">Medido</span></td></tr>
      <tr><td>C4</td><td>O "% ocupada" mede "há algo nosso na fila", não execução. O tempo real exige <code>VICTORY_CARD_SPANS=1</code>.</td><td><code>host.rs:705-742</code>, <code>host/spans.rs</code></td><td><span class="ev l">Lido</span></td></tr>
      <tr><td>C5</td><td>As listas da camada (envio de faixas, comparações, busca do relay, prelúdios) não entram na corrida de timing. Por quadro: ~23 mil faixas enviadas (40 MB), ~7 mil pedaços comparados, 639 buscados (32 MB) e uma barreira UAV global a cada lista de checagem (~40 por quadro).</td><td><code>copystat.rs:1314-1317</code>, <code>host.rs:4721-4964</code>, <code>:4931</code></td><td><span class="ev l">Lido</span> <span class="ev m">Medido</span></td></tr>
      <tr><td>C6</td><td><code>VICTORY_CARD_COMPARE_EVERY</code> (P14) reduz comparações, mas está ligado ao crash dos ~25 min (V-H1). Não usar.</td><td><code>host/lean.rs:1-38</code></td><td><span class="ev l">Lido</span> <span class="ev m">Medido</span></td></tr>
      <tr><td>M1</td><td>O pool de páginas físicas (6,1 GiB pedidos de uma vez) só cresce: <code>XMemFreePhysicalPages</code> nunca devolve páginas.</td><td><code>victory-hle/src/modules/xmem.rs:681-759</code></td><td><span class="ev l">Lido</span></td></tr>
      <tr><td>M2</td><td>Cópias na placa guardam também uma cópia inteira em RAM (<code>Card::staging</code>): ~1 GB a mais.</td><td><code>victory-gpu/src/shadow.rs:110-262</code></td><td><span class="ev l">Lido</span> <span class="ev m">Medido</span> (1.009 MB de cópias)</td></tr>
      <tr><td>M3</td><td>Janelas em grade de 4 MiB seguram bem mais que o pedido: 3,3 GB para 1,6 GB (corrida 60 do autor).</td><td><code>shadow.rs:5313-5341</code></td><td><span class="ev l">Lido</span></td></tr>
      <tr><td>M4</td><td>Pool de snapshots: padrão de 1024 entradas (o comentário fala em 8), até 512 MB guardados.</td><td><code>shadow.rs:1323-1374</code></td><td><span class="ev l">Lido</span></td></tr>
      <tr><td>M5</td><td>A pressão de memória entra com ≤ 3 GiB livres, quase permanente nesta máquina, e só corta pré-busca e staging de texturas. Não existe <code>MEM_RESET</code>, <code>DiscardVirtualMemory</code>, <code>OfferVirtualMemory</code>, <code>SetResidencyPriority</code> nem <code>Evict</code> no motor.</td><td><code>residency.rs:98-159</code></td><td><span class="ev l">Lido</span></td></tr>
      <tr><td>M6</td><td>O mapa de memória detalhado (<code>VICTORY_MEMORY_MAP</code>, 10 classes, comprometido × em RAM) só existe no build com <code>diagnostics</code>; o <code>engine-v2</code> não tem.</td><td><code>copystat.rs:530-712</code>, <code>lib.rs:25-26</code></td><td><span class="ev l">Lido</span></td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 21c.</b> Achados no código do motor.</p>
  <div class="tbl dense"><table>
    <thead><tr><th>ID</th><th>O que fazer</th><th>Ataca</th><th>Ganho esperado</th><th>Risco</th><th>Como medir</th></tr></thead>
    <tbody>
      <tr><td><b>E1</b></td><td><code>VICTORY_FILL_TITLE=1</code></td><td>25,5 ms de "title memory read" (C1, C2)</td><td>−15 a −20 ms/quadro, ~45–50 ms (~20 fps) <span class="ev i">Inferido</span></td><td>Constante antiga num quadro: piscada ou objeto errado</td><td>S4 = S3 + E1: linha "by what settled", ms mediano e fotos nas mesmas trocas de plano</td></tr>
      <tr><td><b>E2</b></td><td><code>VICTORY_WINDOW_KB=1024</code> + <code>VICTORY_WINDOW_TAILS=1</code></td><td>RAM das janelas (M3)</td><td>−1,0 a −1,7 GB</td><td>Baixo</td><td><code>Amostrar-Memoria.ps1</code> + <code>Cruzar-Picos.ps1</code></td></tr>
      <tr><td><b>E3</b></td><td><code>VICTORY_SNAPSHOT_POOL=8</code></td><td>Snapshots (M4)</td><td>−0,4 a −0,9 GB</td><td>Baixo (um pouco mais de CPU)</td><td>Idem</td></tr>
      <tr><td><b>E4</b></td><td><code>VICTORY_DSTORAGE_STAGING_MB=64</code></td><td>Staging do DirectStorage (256 MB)</td><td>−0,2 GB</td><td>Baixo (carregamento mais lento)</td><td>Idem</td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 21d.</b> Testes só de configuração. Ordem: S4 = E1 sozinho (fps); S5 = E2 + E3 + E4 (RAM e picos), cada uma contra a S3 na mesma cena. Como esses interruptores não estão no <code>VICTORY_AB</code>, a comparação é entre sessões; a base variou ~67–71 ms, então só conta efeito acima de ~5 ms.</p>
  <div class="note warn"><strong>Resultado do E1 (S4).</strong> <code>VICTORY_FILL_TITLE=1</code> não mudou o quadro: 73,5 ms mediano, dentro da variação das bases (68–77 ms), e nenhum efeito em memória. A estimativa de −15 a −20 ms não se confirmou nesta cena. Antes do K1, conferir no <code>engine-v2-diag</code> se o relay está mesmo no estágio 2 e se a culpa das esperas mudou (pendência abaixo). <span class="ev m">Medido</span> O resultado de E2–E4 está em 11.7.</div>
  <div class="tbl dense"><table>
    <thead><tr><th>ID</th><th>Mudança de código</th><th>Onde</th><th>Ganho esperado</th><th>Risco</th></tr></thead>
    <tbody>
      <tr><td><b>K1</b></td><td>Declarar as escritas do heap de 174 MB pelo que os shaders realmente escrevem (faixas por view/descritor UAV), não o heap inteiro. Generaliza o E1 sem o risco de constante antiga.</td><td><code>host.rs</code> <code>blocked_by</code>/<code>late_blocked</code> (2992), <code>crate::watch</code></td><td>O mesmo do E1, com segurança</td><td>Médio</td></tr>
      <tr><td><b>K2</b></td><td>Pool de páginas físicas devolve memória: em <code>XMemFreePhysicalPages</code>, <code>DiscardVirtualMemory</code>/<code>MEM_RESET</code> na faixa liberada e limpar o bit de commit.</td><td><code>victory-hle/src/modules/xmem.rs:759</code></td><td>−0,5 a −3 GB residentes</td><td>Médio (validar em visões <code>SEC_RESERVE</code>)</td></tr>
      <tr><td><b>K3</b></td><td>Tirar a cópia em RAM das cópias na placa: enviar as faixas alteradas direto da memória do jogo pelo anel de upload.</td><td><code>shadow.rs</code> <code>card_for</code>, <code>Card::staging</code></td><td>−1 GB</td><td>Médio</td></tr>
      <tr><td><b>K4</b></td><td>Pressão de memória pensada para 16 GB: limiares por fração da RAM física; agir também em janelas ociosas (1 s), snapshots, pools de listas e staging de texturas; <code>OfferVirtualMemory</code> antes de liberar.</td><td><code>residency.rs:98-159</code>, <code>list.rs:310/336</code>, <code>host.rs:385</code></td><td>−0,5 a −2 GB nos picos</td><td>Baixo</td></tr>
      <tr><td><b>K5</b></td><td>Espera bloqueante de fence só até o valor pedido, sem assentar tudo e sem segurar a trava de submissão.</td><td><code>fence.rs:111-117</code> → <code>relay_wait(WHY_FENCE, |_| fence.value &gt;= v)</code></td><td>−2 ms/quadro aqui; mais em cenas com mais fences</td><td>Baixo a médio</td></tr>
      <tr><td><b>K6</b></td><td>Menos trabalho de GPU da camada: juntar as ~23 mil faixas vizinhas; uma comparação por lote em vez de uma por submissão; tirar a barreira UAV global de cada lista de checagem.</td><td><code>shadow::card_dirty</code>, <code>send::take</code>, <code>host.rs:4584-4967</code> (barreira em 4931)</td><td>Alguns ms de placa e menos vazios</td><td>Médio</td></tr>
      <tr><td><b>K7</b></td><td>Portar o pr83 (<code>wait_for_slots</code>, <code>VICTORY_THIN_GATE</code>, liberar slots no início do pouso). Só vale se aparecer "no free dynamic descriptor slots" (C1b teve 1).</td><td><code>draw.rs:2240/2314/4558</code>, <code>relay_land</code>, <code>list/thin.rs</code></td><td>Evita esperas raras</td><td>Médio</td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 21e.</b> Mudanças de código, cada uma atrás de interruptor e comparada com <code>VICTORY_AB</code>.</p>
</div>
<div class="col">
  </div>

### Ferramenta que falta antes de K1–K6

<div class="col">
  <p><b>F1, build <code>engine-v2-diag</code>:</b> o <code>engine-v2</code> com a feature <code>diagnostics</code>. Libera <code>VICTORY_MEMORY_MAP</code> (RAM por classe), as linhas de culpa das esperas, <code>VICTORY_AB</code> (comparar na mesma sessão) e <code>VICTORY_CARD_SPANS=1</code>/<code>VICTORY_TIMELINE</code> (tempo real da placa, separando jogo e camada). Hoje só o <code>engine-diag</code> (0.2.4 sem as correções do v2) tem isso. Resolve também a N6.</p>
  </div>

### Plano de teste e metas

<div class="col">
</div>
<div class="wide">
  <div class="tbl dense"><table>
    <thead><tr><th>Sessão</th><th>Motor</th><th>Muda em relação à S3</th><th>Decide</th></tr></thead>
    <tbody>
      <tr><td>S4</td><td>engine-v2</td><td><code>VICTORY_FILL_TITLE=1</code></td><td>E1: o ms/quadro cai? A imagem continua certa nas fotos?</td></tr>
      <tr><td>S5</td><td>engine-v2</td><td>E2 + E3 + E4</td><td>RAM do motor abaixo de ~15 GB? Os picos somem?</td></tr>
      <tr><td>S6</td><td>engine-v2-diag (F1)</td><td><code>VICTORY_MEMORY_MAP</code>, <code>VICTORY_CARD_SPANS=1</code></td><td>RAM por classe e tempo real da placa → priorizar K2–K6</td></tr>
      <tr><td>S7+</td><td>builds com K1…</td><td>um K por vez, atrás de interruptor e com <code>VICTORY_AB</code></td><td>Ganho de cada mudança de código</td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 21f.</b> Todas na cena de abertura (Enter na tela de conta), 12 min, com <code>Vigiar-Hipoteses.ps1</code>, <code>Amostrar-Memoria.ps1</code> e <code>Cruzar-Picos.ps1</code>. <b>Metas:</b> quadro mediano ≤ 50 ms (20 fps); p10 ≥ 15 fps; nenhum quadro &gt; 150 ms depois do primeiro minuto; RAM privada do motor ≤ 12 GB.</p>
</div>
<div class="col">
  </div>

### Pendências e incertezas

<div class="col">
  <ul>
    <li>O log da S3 imprime "the relay per frame (VICTORY_RELAY=1)", embora a sessão defina <code>VICTORY_RELAY=2</code>. Pode ser só o texto fixo da linha. Se o relay estiver de fato no estágio 1, ele espera todas as submissões, não só as que escrevem a memória lida, e o ganho do E1 e do K1 muda. Conferir no <code>engine-v2-diag</code> antes do K1.</li>
    <li>O ganho do E1 é estimativa: o autor mediu ~30 ms noutra cena e noutra placa.</li>
    <li>O trabalho de GPU da camada não foi medido nesta máquina (F1 + <code>VICTORY_CARD_SPANS</code>).</li>
    <li>As economias de RAM vêm da leitura do código e de corridas do autor; a tabela real sai do <code>VICTORY_MEMORY_MAP</code> (S6).</li>
  </ul>
  <div class="note amd"><strong>O que isso diz sobre a via AMD.</strong> Os motores têm o mesmo desenho, então vários achados apontam para o nosso código. <span class="ev s">Suposição</span>
    <ul>
      <li><b>C1/C2 → H17:</b> se o GambiarraLauncher também trata como escrita inteira a memória que a GPU poderia escrever, parte dos 78 ms de "procurar o que os shaders escreveram" e das esperas é falso alarme. A Fase 1b (0 MB escritos pela GPU nas janelas) é um indício.</li>
      <li><b>M1/K2 → xmem.rs:</b> conferir se o nosso pool de páginas físicas também nunca devolve memória (RAM privada de 15,9 GB na RX 550).</li>
      <li><b>M2/K3 → <code>shadow.rs</code>:</b> as nossas cópias de buffer na placa podem ter a mesma cópia inteira em RAM.</li>
      <li><b>M3/E2 → H6:</b> o ~1 GB de sobra da grade de 4 MiB é o mesmo fenômeno; testar janela de 1 MiB.</li>
      <li><b>M5/K4 → ponto E do roteiro AMD.</b></li>
      <li><b><code>WC_NO_BACK</code>:</b> a nossa Fase 2 precisa de tamanho mínimo, ou repete as cutscenes pretas.</li>
    </ul>
  </div>
</div>
<div class="col">
  </div>

## 11.7 Redução de RAM por configuração: S5 e S5b

<div class="col">
  <p>O motor usa ~19 GB numa máquina de 15,7 GB, e as sessões anteriores ligaram as travadas à paginação (N3, N9). Aqui foram testadas as quatro variáveis E2–E4 da Tabela 21d, que diminuem estruturas de memória da camada sem compilar nada. Em duas sessões independentes, na mesma cena, o p90 caiu para 107 ms, a RAM livre dobrou e as travadas acima de 150 ms ficaram menos frequentes. O fps médio não mudou, e as travadas grandes diminuíram, mas não sumiram.</p>
</div>
<div class="wide">
  <div class="stats">
    <div class="stat"><div class="k">p90 do quadro</div><div class="v">134–407 → 107 ms</div><div class="d">bases → S5 e S5b</div></div>
    <div class="stat"><div class="k">RAM livre (mediana)</div><div class="v">~0,65 → ~1,2 GB</div><div class="d">no PC inteiro</div></div>
    <div class="stat"><div class="k">Quadros acima de 150 ms</div><div class="v">6–9 → 3–5</div><div class="d">em 5 min de cena</div></div>
    <div class="stat"><div class="k">Quadro mediano</div><div class="v">68–77 → 66–67 ms</div><div class="d">sem ganho real</div></div>
  </div>
  <div class="tbl dense"><table>
    <thead><tr><th>Variável (motor atual)</th><th>Valor</th><th>Padrão</th><th>O que reduz</th><th>Equivalente no GambiarraLauncher</th></tr></thead>
    <tbody>
      <tr><td><code>VICTORY_WINDOW_KB</code></td><td class="n">1024</td><td class="n">4096</td><td>Grade das janelas que espelham a memória do jogo: 1 MiB em vez de 4 MiB, menos memória segurada além do pedido (<code>shadow.rs:5326-5341</code>).</td><td><code>GAMBIARRA_WINDOW_KB</code></td></tr>
      <tr><td><code>VICTORY_WINDOW_TAILS</code></td><td class="n">1</td><td class="n">desligado</td><td>Pedaço final de uma janela feito só do tamanho pedido (<code>shadow.rs:5366-5369</code>).</td><td><code>GAMBIARRA_WINDOW_TAILS</code></td></tr>
      <tr><td><code>VICTORY_SNAPSHOT_POOL</code></td><td class="n">8</td><td class="n">1024</td><td>Quantos buffers de snapshot ficam guardados para reuso (<code>shadow.rs:1349-1352</code>).</td><td><code>GAMBIARRA_SNAPSHOT_POOL</code></td></tr>
      <tr><td><code>VICTORY_DSTORAGE_STAGING_MB</code></td><td class="n">64</td><td class="n">256</td><td>Piso do buffer de staging do DirectStorage (<code>victory-hle/src/modules/dstorage.rs:233-239</code>).</td><td><code>GAMBIARRA_DSTORAGE_STAGING_MB</code></td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 21g.</b> Variáveis testadas, cada uma conferida no código-fonte do motor antes do teste <span class="ev l">Lido</span>. A última coluna só troca o prefixo; os nomes ainda não foram conferidos no código do GambiarraLauncher.</p>
</div>
<div class="col">
  </div>

### Como foi medido

<div class="col">
  <ul>
    <li><b>Máquina e motor:</b> a da Tabela 18, <code>engine-v2</code> com a configuração do <code>Jogar-Melhor.cmd</code> (VRAM para texturas 75%, reserva de render targets 1.280 MB, P14 desligado).</li>
    <li><b>Cena:</b> a abertura em tempo real, alcançada com uma tecla e rodada sem jogador.</li>
    <li><b>Janela comparável:</b> sem jogador, o conteúdo só é o mesmo entre sessões nos primeiros ~5 min (mesmos draws por minuto), então a comparação usa os minutos 0–4.</li>
    <li><b>Medidas:</b> log do motor (linha de ritmo a cada ~5 s) e um amostrador a cada segundo (páginas lidas do disco, RAM livre, memória do motor).</li>
    <li><b>Bases:</b> S1 e S3 (configuração base) e S4 (base + <code>VICTORY_FILL_TITLE=1</code>, que não mexe em memória nem mudou o quadro).</li>
  </ul>
</div>
<div class="wide">
  <div class="tbl"><table>
    <thead><tr><th>Sessão</th><th>Tipo</th><th>Quadro mediano</th><th>p90</th><th>Pior quadro</th><th>Quadros &gt; 150 ms</th><th>RAM livre (med.)</th><th>Paginação med. / p90 (pág./s)</th><th>Memória do motor (med.)</th></tr></thead>
    <tbody>
      <tr><td>S1</td><td>base</td><td class="n">77,4 ms</td><td class="n">407,2 ms</td><td class="n">1.291 ms</td><td class="n">9</td><td class="n">—</td><td class="n">—</td><td class="n">—</td></tr>
      <tr><td>S3</td><td>base</td><td class="n">68,0 ms</td><td class="n">133,5 ms</td><td class="n">2.611 ms</td><td class="n">6</td><td class="n">633 MB</td><td class="n">8.147 / 73.448</td><td class="n">19,5 GB</td></tr>
      <tr><td>S4</td><td>base*</td><td class="n">73,5 ms</td><td class="n">151,2 ms</td><td class="n">1.591 ms</td><td class="n">7</td><td class="n">723 MB</td><td class="n">8.193 / 66.892</td><td class="n">19,1 GB</td></tr>
      <tr><td><b>S5</b></td><td><b>teste</b></td><td class="n">65,9 ms</td><td class="n y">107,0 ms</td><td class="n y">289 ms</td><td class="n y">3</td><td class="n y">1.207 MB</td><td class="n">7.142 / 56.418</td><td class="n">19,1 GB</td></tr>
      <tr><td><b>S5b</b></td><td><b>teste</b></td><td class="n">66,6 ms</td><td class="n y">107,1 ms</td><td class="n">1.182 ms</td><td class="n y">5</td><td class="n y">1.144 MB</td><td class="n">5.617 / 64.482</td><td class="n">19,0 GB</td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 21h.</b> Minutos 0–4 da cena, só quadros de cena (mais de 500 draws). *S4 = base + <code>VICTORY_FILL_TITLE=1</code>, sem efeito em memória. S1 não tinha o amostrador de memória. <span class="ev m">Medido</span></p>
  <figure>
    <div class="fig">
    <svg viewBox="0 0 640 270" role="img" aria-labelledby="f4t">
      <title id="f4t">p90 do quadro por sessão: bases entre 134 e 407 ms, testes em 107 ms</title>
      <line class="grid" x1="110" y1="34" x2="110" y2="230"/><line class="grid" x1="225" y1="34" x2="225" y2="230"/><line class="grid" x1="340" y1="34" x2="340" y2="230"/><line class="grid" x1="455" y1="34" x2="455" y2="230"/><line class="grid" x1="570" y1="34" x2="570" y2="230"/>
      <text x="110" y="248" font-size="11" text-anchor="middle" class="t-muted">0</text><text x="225" y="248" font-size="11" text-anchor="middle" class="t-muted">100</text><text x="340" y="248" font-size="11" text-anchor="middle" class="t-muted">200</text><text x="455" y="248" font-size="11" text-anchor="middle" class="t-muted">300</text><text x="570" y="248" font-size="11" text-anchor="middle" class="t-muted">400 ms</text>
      <rect class="s5" x="110" y="10" width="12" height="12"/><text x="128" y="21" font-size="12">base</text>
      <rect class="s3" x="180" y="10" width="12" height="12"/><text x="198" y="21" font-size="12">com as quatro variáveis</text>
      <text x="100" y="58" font-size="13" text-anchor="end">S1 (base)</text><rect class="s5" x="110" y="44" width="468.3" height="22" rx="2"/><text x="584" y="60" font-size="12">407</text>
      <text x="100" y="98" font-size="13" text-anchor="end">S3 (base)</text><rect class="s5" x="110" y="84" width="153.5" height="22" rx="2"/><text x="270" y="100" font-size="12">134</text>
      <text x="100" y="138" font-size="13" text-anchor="end">S4 (base*)</text><rect class="s5" x="110" y="124" width="173.9" height="22" rx="2"/><text x="290" y="140" font-size="12">151</text>
      <text x="100" y="178" font-size="13" text-anchor="end" font-weight="600">S5</text><rect class="s3" x="110" y="164" width="123.1" height="22" rx="2"/><text x="239" y="180" font-size="12" font-weight="600">107</text>
      <text x="100" y="218" font-size="13" text-anchor="end" font-weight="600">S5b</text><rect class="s3" x="110" y="204" width="123.2" height="22" rx="2"/><text x="239" y="220" font-size="12" font-weight="600">107</text>
    </svg>
    </div>
    <figcaption class="caption"><b>Figura 4.</b> p90 do quadro nos minutos 0–4 (os 10% piores quadros ficam acima deste valor). Cinza: bases; azul: com as quatro variáveis.</figcaption>
  </figure>
</div>
<div class="col">
  <div class="note key"><strong>Repetiu nas duas sessões.</strong> p90 em 107 ms nas duas (bases: 134–407 ms), RAM livre perto de 1,2 GB nas duas (bases: 0,63–0,72 GB), menos travadas acima de 150 ms (3 e 5 contra 6–9) e paginação mediana menor (5.617–7.142 contra ~8.150 páginas/s).</div>
  <div class="note"><strong>A média não muda, e é o esperado.</strong> O fps médio (~15) é limitado pela espera entre CPU e placa dentro da camada (11.6), não pela memória; a paginação explica os piores quadros. Por isso o ganho aparece no p90 e nas travadas, não no quadro mediano.</div>
  <div class="note warn"><strong>Limites.</strong> A memória privada do motor ficou igual (~19 GB): a economia real foi de ~0,5 GB de RAM física, menos que os 1,6–2,8 GB estimados pela leitura do código. O pior quadro variou muito entre as repetições (289 e 1.182 ms): as travadas grandes diminuem, mas não somem. São duas sessões numa só cena e numa só máquina.</div>
  <p><b>Efeitos colaterais:</b> nenhum observado. Imagem correta nas fotos tiradas a cada 30 s, nenhuma queda, nenhum erro de memória no log.</p>
  <p><b>Recomendação:</b> adotar as quatro variáveis como nova configuração base para jogar e para os próximos testes.</p>
<pre>VICTORY_WINDOW_KB=1024
VICTORY_WINDOW_TAILS=1
VICTORY_SNAPSHOT_POOL=8
VICTORY_DSTORAGE_STAGING_MB=64</pre>
  <p>Para tirar as travadas grandes de vez, a RAM do motor precisa cair abaixo da RAM física, o que exige mudanças de código: devolver ao Windows as páginas que o jogo libera (K2), tirar a cópia em RAM das cópias na placa (K3) e uma lógica de pressão de memória pensada para 16 GB (K4). O primeiro passo é o build <code>engine-v2-diag</code> (F1), que mostra a RAM por consumidor.</p>
  <div class="note amd"><strong>Para a via AMD.</strong> A grade de 1 MiB é o teste direto da H6 (o ~1 GB de sobra das janelas na RX 550). Antes, conferir se o GambiarraLauncher tem os mesmos interruptores com o prefixo <code>GAMBIARRA_</code>. <span class="ev s">Suposição</span></div>
</div>
<div class="col">
  </div>
