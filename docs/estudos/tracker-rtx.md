---
title: Tracker de testes na RTX
---

<script setup>
import painel from './painel-tracker.html?raw'
</script>

# Tracker de testes na RTX

<div class="col">
  <p>A partir de 28/11/2026 os testes seguem numa segunda máquina, que responde o lado NVIDIA. Tudo que se mede fica nesta seção: método, achados, hipóteses, diário e um painel gerado dos logs.</p>
  </div>

## 11.1 Máquina, motor e ferramentas

<div class="col">
</div>
<div class="wide">
  <div class="tbl"><table>
    <thead><tr><th>Item</th><th>Valor</th><th>Observação</th></tr></thead>
    <tbody>
      <tr><td>GPU</td><td>RTX 3060 Ti, 8 GB (driver 32.0.16.1088)</td><td>Mesh shaders, só ondas de 32 lanes. Orçamento de VRAM do Windows ~7.031 MB.</td></tr>
      <tr><td>CPU / RAM</td><td>i5-12600K (Intel) / 15,7 GB</td><td>Instruções Zen 2 do console são emuladas (H9).</td></tr>
      <tr><td>Sistema</td><td>Windows 11 Pro 26300</td><td>Plano de energia e GameDVR ajustados para teste (<code>ALTERACOES-WINDOWS.txt</code>).</td></tr>
      <tr><td>Motor</td><td>VIctory / AconteseNvidia 0.2.4</td><td><code>engine-v2</code> (melhor configuração) e <code>engine-diag</code> (único com <code>VICTORY_AB</code> e <code>VICTORY_SKIP_PIPELINES</code>).</td></tr>
      <tr><td>Configuração base</td><td><code>Jogar-Melhor.cmd</code></td><td>engine-v2, VRAM para texturas 75%, reserva de render targets 1.280 MB / 5 s, P14 desligado, DLSS desligado. A partir da S5: <code>VICTORY_WINDOW_KB=1024</code>, <code>VICTORY_WINDOW_TAILS=1</code>, <code>VICTORY_SNAPSHOT_POOL=8</code>, <code>VICTORY_DSTORAGE_STAGING_MB=64</code> (11.7).</td></tr>
      <tr><td>Cena de teste</td><td>Abertura do jogo em tempo real</td><td>Uma tecla (Enter na tela de conta) e roda sem jogador: cena fixa e repetível.</td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 18.</b> Máquina de testes NVIDIA.</p>
  <div class="tbl"><table>
    <thead><tr><th>Ferramenta</th><th>O que faz</th><th>Onde grava</th></tr></thead>
    <tbody>
      <tr><td><code>Fase2-Cortes.ps1 -Minutos N -Vars "..." -Nome X</code></td><td>Abre o motor com os padrões do launcher, log info, e fecha depois de N minutos.</td><td><code>acontese/dados/logs/fase2-*.log</code> + nota <code>.txt</code></td></tr>
      <tr><td><code>Vigiar-Hipoteses.ps1</code></td><td>A cada 30 s: fps, picos, RAM livre, paginação, RAM do motor, VRAM, esperas, traduções.</td><td><code>*.vigia.csv</code>, <code>*.vigia.txt</code></td></tr>
      <tr><td><code>tracker/Tecla.ps1</code></td><td>Manda teclas pelo <code>VICTORY_KEYS_FILE</code>, sem mexer no mouse.</td><td><code>tracker/teclas.txt</code></td></tr>
      <tr><td><code>tracker/Foto-Jogo.ps1</code></td><td>Fotografa só a janela do jogo, mesmo coberta (<code>PrintWindow</code>).</td><td><code>tracker/fotos/</code></td></tr>
      <tr><td><code>tracker/Atualizar-Tracker.ps1</code></td><td>Relê todos os logs e reescreve o painel 11.5.</td><td>este arquivo + <code>tracker/sessoes.csv</code></td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 19.</b> Ferramentas. IDs: H = Tabela 15; M = Tabela 17; V-H = sinais do vigia; N = novas desta máquina.</p>
</div>
<div class="col">
  </div>

## 11.2 Achados principais

<div class="col">
  <ul>
    <li><b>A camada serializa o quadro (N1, revisada).</b> Na abertura (S1) o quadro mediano é 70,8 ms: a CPU prepara por 37,9 ms, espera a placa por 25,7 ms e copia de volta por 17,1 ms. A soma (80,7 ms) passa pouco do quadro: as fases quase não se sobrepõem. O trabalho de GPU do jogo, medido comando a comando (D2), soma 37,9 ms com a medição serializando tudo; o comando da camada na placa (<code>alias copy</code>) é só 1,4 ms. A placa aparece "88–93% ocupada" porque há sempre algo na fila, não porque calcula esse tempo todo. <span class="ev m">Medido</span> · leitura <span class="ev i">Inferido</span></li>
    <li><b>A RAM do PC é o limite de estabilidade (N3, N9).</b> O motor fica com 19,2–19,9 GB privados numa máquina de 15,7 GB; RAM livre mediana ~475 MB. Na S1, os quatro intervalos com quadros acima de 300 ms tiveram paginação mediana de ~20.600 páginas/s, contra ~4.500 nos 15 sem pico. Uma travada: 900 ms de quadro, 732 ms preparando, 309 ms copiando 82 MB, 0 ms na placa. <span class="ev m">Medido</span> · relação <span class="ev i">Inferido</span></li>
    <li><b>Crash dos ~25 min (V-H1).</b> L2 e L3, com P14 (<code>VICTORY_CARD_COMPARE_EVERY=30</code>), caíram no mesmo ponto; C1b, sem P14, rodou 39,8 min e fechou normalmente. <span class="ev m">Medido</span></li>
    <li><b>HLE, em todas as 21 sessões.</b> 13 chamadas ao <code>0x218</code> e 16 ao <code>0x1c8</code> sem implementação; FSR do pacote recusado; 29 "FSR4 FAILED"; no Intel, ~2,1 milhões de instruções de console emuladas por sessão longa. <span class="ev m">Medido</span></li>
  </ul>
  </div>

## 11.3 Quadro de hipóteses

<div class="col">
  <p class="legend">Status: <span class="st ok">confirmada</span> <span class="st sup">apoiada</span> <span class="st open">aberta</span> <span class="st rev">revisada</span> <span class="st no">derrubada</span></p>
</div>
<div class="wide">
  <div class="tbl dense"><table>
    <thead><tr><th>ID</th><th>Área</th><th>Hipótese</th><th>Status</th><th>Evidência</th><th>Próximo teste</th></tr></thead>
    <tbody>
      <tr><td>N1</td><td>Camada</td><td>O quadro é a soma quase serial de preparo na CPU, GPU e cópia de volta; falta sobreposição.</td><td><span class="st rev">revisada</span></td><td>A primeira versão ("o gargalo é a thread de envio") estava errada. S1: 37,9 + 25,7 + 17,1 ms ≈ 70,8 ms. D2: GPU do jogo 37,9 ms. S3: dos 27,9 ms de espera da thread de envio, 25,5 ms são "title memory read" (heap de 174 MB declarado escrito inteiro) e 2,4 ms são fence (11.6). S4: <code>VICTORY_FILL_TITLE=1</code> não mudou o quadro (73,5 ms).</td><td>S2 e S4 sem efeito. Próximo: <code>engine-v2-diag</code> para conferir o relay e a culpa das esperas; depois K1 e K5 (11.6); PIX e PipelinedPostprocess (12.3).</td></tr>
      <tr><td>H10</td><td>Camada</td><td>Na RTX o piso da camada é menor, mas não zero.</td><td><span class="st sup">apoiada</span></td><td>GPU do jogo ~38 ms de um quadro de ~71 ms.</td><td>Degrau "sem shaders" depende de N6.</td></tr>
      <tr><td>N2</td><td>Camada</td><td>A espera por flights (0–26 ms) explica parte da diferença de fps entre sessões.</td><td><span class="st open">aberta</span></td><td>Painel B: de 0,1 (L-30min) a 25,8 ms (C1b) com fps parecido.</td><td>Comparar sessões na mesma cena.</td></tr>
      <tr><td>N3</td><td>Memória</td><td>A RAM do PC é o limite: o motor passa da RAM física e o Windows pagina.</td><td><span class="st sup">apoiada</span></td><td>S1: 19,2–19,3 GB, RAM livre mediana 478 MB, paginação mediana 4.101/s. C1b: 19,9 GB, 475 MB. S5/S5b: RAM livre ~1,2 GB, mas memória privada igual (~19 GB) (11.7).</td><td>E2–E4 adotados como base. S6 com <code>VICTORY_MEMORY_MAP</code>; depois K2–K4 e heap sobre a seção (H14).</td></tr>
      <tr><td>N9</td><td>Memória</td><td>Os picos acima de 300 ms são cópias batendo em páginas que o Windows tirou da RAM.</td><td><span class="st sup">apoiada</span></td><td>Picos com ~20.600 páginas/s contra ~4.500; quadro de 900 ms com 309 ms de cópia e 0 ms de GPU. S5/S5b: com menos RAM em uso, p90 de 134–407 para 107 ms e quadros &gt; 150 ms de 6–9 para 3–5 (11.7).</td><td>S5/S5b reduziram os picos (11.7); falta K2–K4 para levar a RAM abaixo da física; PIX/WPA para correlacionar faltas de página com as cópias (12.3 passo 1).</td></tr>
      <tr><td>M1</td><td>Memória</td><td>Janelas só-leitura podem ir para <code>GPU_UPLOAD</code> (ReBAR) nesta placa.</td><td><span class="st open">aberta</span></td><td>Não medido na RTX.</td><td>Ver se o motor detecta <code>GPU_UPLOAD</code>; antes, testar H14, que não gasta VRAM.</td></tr>
      <tr><td>V-H7</td><td>Memória</td><td>VRAM cheia faz texturas esperarem.</td><td><span class="st open">aberta</span></td><td>~6,1 GB em uso, ~1 GB vazio nos blocos, 1 aviso "no room" por sessão. Com 90% o jogo caiu aos 12 min.</td><td>Manter 75%.</td></tr>
      <tr><td>V-H1</td><td>Estabilidade</td><td>O P14 causa o crash dos ~25 min.</td><td><span class="st sup">apoiada</span></td><td>Com P14: L2 e L3 caíram. Sem P14: C1b 39,8 min.</td><td>Segunda sessão longa sem P14 passando do mesmo ponto.</td></tr>
      <tr><td>N4</td><td>Shaders</td><td>Dois compute shaders wave64 não traduzem em placa só-wave32 e seus draws somem.</td><td><span class="st ok">confirmada</span></td><td>Hashes <code>6b82bc7d22016cb5</code> e <code>a10179ab7eda0dc3</code>: "no wave32 lowering for this wave64 program". Inverso da RX 550.</td><td>Achar os passes em <code>shaders-nomes.txt</code>; rebaixar intrínsecos de onda (12.2).</td></tr>
      <tr><td>N5</td><td>Descritores</td><td>O heap de vistas do host (1.000.000) é pequeno: vistas além dele leem slot nulo.</td><td><span class="st sup">apoiada</span></td><td>1.245.184 vistas pedidas (C1b). Headers D3D12: 1.000.000 é o limite dos tiers 1 e 2.</td><td>Consultar <code>ResourceBindingTier</code>; tentar heap maior; senão sub-alocar (12.3 passo 5).</td></tr>
      <tr><td>N7</td><td>Imagem</td><td>No começo de um plano, texturas ainda não enviadas aparecem como ruído colorido.</td><td><span class="st open">aberta</span></td><td>Rosto em ruído num plano e correto no seguinte; 200 avisos "texture picked by index changed after its upload" por sessão.</td><td>Foto a cada troca de plano + contagem de avisos; manter substituto até a fence do upload (12.2).</td></tr>
      <tr><td>N8</td><td>Imagem</td><td>Olhos com brilho branco forte nos close-ups.</td><td><span class="st open">aberta</span></td><td>S1, foto do close-up.</td><td>Comparar com referência; procurar o shader de olho.</td></tr>
      <tr><td>H4 · M2</td><td>HLE</td><td>Os slots <code>0x218</code>/<code>0x1c8</code> criam pipelines a partir de blobs; o crash FSR 4 passa por eles.</td><td><span class="st sup">apoiada</span></td><td>Pares (ponteiro, tamanho) e hash de 64 bits; <code>0x218</code> com 4 blocos (cara de compute), <code>0x1c8</code> com 6 (cara de gráfico).</td><td>Logar os primeiros bytes de cada bloco e o chamador.</td></tr>
      <tr><td>M9</td><td>HLE</td><td>FSR do pacote recusado; FSR4 falha.</td><td><span class="st ok">confirmada</span></td><td>Todas as sessões.</td><td>Loader DX12 com FSR 3 (4.10, 12.3 passo 3).</td></tr>
      <tr><td>H9 · M8</td><td>HLE</td><td>No Intel, instruções Zen 2 ausentes são emuladas.</td><td><span class="st ok">confirmada</span></td><td>~2,1 milhões numa sessão de 40 min.</td><td>Emulações por segundo; <code>MWAITX</code> em laço quente?</td></tr>
      <tr><td>N6</td><td>Ferramentas</td><td>Falta um build com diagnostics igual ao v2 e um jeito de deixar de fora todos os shaders (<code>VICTORY_LEAVE_OUT</code> só aceita hashes; ~3.400).</td><td><span class="st open">aberta</span></td><td>engine-diag é baseado no 0.2.4 original.</td><td>Mudança pequena no motor: filtro por prefixo, como o <code>GAMBIARRA_SKIP_PASSES</code>.</td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 20.</b> Quadro de hipóteses da máquina RTX. Atualizado à mão depois de cada sessão; a coluna "Próximo teste" agora aponta para a seção 12.</p>
</div>
<div class="col">
  </div>

## 11.4 Diário

<div class="col">
</div>
<div class="wide">
  <div class="tbl"><table>
    <thead><tr><th>Quando</th><th>Sessão</th><th>Objetivo</th><th>Resultado</th></tr></thead>
    <tbody>
      <tr><td>28/11 10:48–15:02</td><td>20 sessões anteriores</td><td>Achar a melhor configuração e a causa do crash dos ~25 min.</td><td>Melhor: engine-v2, VRAM 75%, P14 desligado (~14 fps). Crash ligado ao P14.</td></tr>
      <tr><td>28/11 16:02–16:14</td><td>S1-base-rtx</td><td>Base da nova rodada e teste do controle remoto (teclas por arquivo, fotos).</td><td>14,1 fps, 70,8 ms, p10 7,9 fps; 6 quadros &gt; 300 ms ligados a paginação alta. Rosto em ruído. Levou à revisão da N1 e às N7, N8, N9.</td></tr>
      <tr><td>28/11</td><td>S2</td><td>Testar <code>VICTORY_ASYNC_SUBMIT</code> e <code>VICTORY_SYNC_FINE</code> contra a espera da thread de envio.</td><td>Sem mudança. O código explica: esses interruptores não passam pelo caminho da espera (<code>queue/behind.rs:753-762</code>, <code>descriptor.rs:713</code>).</td></tr>
      <tr><td>28/11</td><td>S3</td><td>Nova base para medir a espera por motivo.</td><td>67,1 ms mediano; preparo 26,1, espera da placa 34,0, cópia de volta 15,1 ms; 25,5 ms de espera por "title memory read". Todos os picos coincidiram com paginação alta. Levou ao estudo 11.6.</td></tr>
      <tr><td>28/11</td><td>S4</td><td>E1: <code>VICTORY_FILL_TITLE=1</code>.</td><td>73,5 ms mediano, p90 151 ms; sem efeito no quadro nem na memória.</td></tr>
      <tr><td>28/11</td><td>S5</td><td>E2 + E3 + E4 (quatro variáveis de memória).</td><td>65,9 ms mediano, p90 107 ms, pior quadro 289 ms, 3 quadros &gt; 150 ms, RAM livre 1.207 MB. Sem efeitos colaterais.</td></tr>
      <tr><td>28/11</td><td>S5b</td><td>Repetição da S5.</td><td>66,6 ms mediano, p90 107 ms, pior quadro 1.182 ms, 5 quadros &gt; 150 ms, RAM livre 1.144 MB. Confirmou a S5; as quatro variáveis viram a nova base (11.7).</td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 21.</b> Diário de sessões.</p>
</div>
<div class="col">
  </div>

## 11.5 Painel automático

<div class="col">
  <p>Gerado por <code>tracker/Atualizar-Tracker.ps1</code> a partir dos logs. Não editar à mão: o conteúdo entre os marcadores é reescrito a cada execução.</p>
</div>
<div class="wide">
<div class="painel-tracker" v-html="painel"></div>
</div>
<div class="col">
  </div>
