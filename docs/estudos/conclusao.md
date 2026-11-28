---
title: Roteiro, conclusão e hardware
---

# Roteiro, conclusão e hardware

## 8. Roteiro por lado {#roteiro}

### 8.1 Via AMD: pontos de ataque por prioridade

<div class="col">
</div>
<div class="wide">
  <div class="tbl"><table>
    <thead><tr><th>Ponto</th><th>Ação</th><th>Onde / interruptor</th><th>Meta</th><th>Estado</th></tr></thead>
    <tbody>
      <tr><td>0</td><td>Arrumar a casa: separar o projeto antigo do launcher e do jogo em pastas próprias, corrigindo caminhos e scripts; commits pequenos por tema (<code>RENDER_SIZE</code>, <code>NEUTRAL_PASSES</code>, portes do Belobug, estudo).</td><td>branch <code>codex/gambiarra-main-synced</code></td><td>Build e corrida curta no caminho novo; nada só no disco</td><td><span class="st open">aberto</span></td></tr>
      <tr><td>A</td><td>Passar dos Termos com a sequência corrigida; alternativa: save avançado, com backup e verificação.</td><td><code>GAMBIARRA_KEYS</code> (4.11)</td><td>Gameplay alcançado em toda corrida</td><td><span class="st sup">causa achada</span></td></tr>
      <tr><td>B</td><td>Cena preta: trocar a view da entrada do lux para SRV de textura (H16); validar <code>lux</code> &gt; 0 e variável sem <code>FORCE_LUX</code>; depois os slots nulos restantes (<code>port_descriptors.rs</code>) e composite/FSR.</td><td><code>lightprobe.rs</code> (portado), <code>draw.rs</code>, <code>port_descriptors.rs</code> (Belobug)</td><td>Cena visível em captura, sem fator forçado</td><td><span class="st sup">causa achada</span></td></tr>
      <tr><td>C1</td><td>Heap sobre a seção para janelas só-leitura (H14).</td><td>interruptor novo; <code>xmem.rs</code>, <code>shadow.rs</code></td><td>Compartilhada &lt; 3 GB; cópias &lt; 20 ms</td><td><span class="st open">proposto</span></td></tr>
      <tr><td>C2</td><td>Fase 2: não devolver o que a CPU não lê, guiado pelo write-watch (as janelas são memória de seção).</td><td><code>EXACT_BACK</code>, <code>land.rs</code>; proposto <code>GAMBIARRA_WC_KEEPS</code>, com tamanho mínimo (o <code>VICTORY_WC_NO_BACK</code> sem mínimo deu cutscenes pretas, 11.6)</td><td>"finding + putting back" &lt; 50 ms</td><td><span class="st open">aberto</span></td></tr>
      <tr><td>C3</td><td>Abrir espaço na VRAM: grade &lt; 4 MiB, alvos fixos, <code>TEXTURE_MAX</code> além de <code>held_only</code>, barreira no lugar de cópia de aliasing (M4).</td><td><code>copystat.rs</code>, <code>resource.rs</code></td><td>VRAM ≤ 100%</td><td><span class="st open">aberto</span></td></tr>
      <tr><td>D</td><td>Cache de pipelines: correção de 4.12, depois <code>warm</code> no primeiro boot; portar o melhor do <code>cache.rs</code>.</td><td><code>pipeline/library.rs</code></td><td>2ª execução sem draws descartados</td><td><span class="st sup">causa achada</span></td></tr>
      <tr><td>F</td><td>FSR: encaminhar o loader do título para o loader DX12 com FSR 3 (4.10); ou stub de <code>ffxQuery</code> pass-through.</td><td><code>kernel.rs</code> (<code>HostPolicy</code>), módulo HLE do FidelityFX</td><td>Sem remendo de 8 fases; resolução interna menor com imagem estável</td><td><span class="st open">aberto</span></td></tr>
      <tr><td>E</td><td>RAM do processo: 10 min para separar platô de vazamento; 241 listas nunca resetadas; 1,26 mi alocações pequenas.</td><td><code>list.rs</code>, alocador</td><td>&lt; 10 GB estável</td><td><span class="st open">aberto</span></td></tr>
      <tr><td>G</td><td>Portar <code>merge.rs</code>, thread de envio e <code>bink.rs</code>; só depois shaders (<code>NEUTRAL_PASSES</code>, baricêntricas no leitor).</td><td><code>gpu/src/indirect</code>, <code>neutral.rs</code></td><td>Ganho no ms/quadro total</td><td><span class="st open">aberto</span></td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 18a.</b> Roteiro AMD. Se C1–C3 cumprirem as metas, o quadro do degrau 2 cai de ~830 para 300–450 ms (2–3 fps na abertura).</p>
</div>
<div class="col">
  </div>

### 8.2 Via NVIDIA

<div class="col">
  <ol>
    <li><b>Só configuração, feito</b> (11.6, 11.7): E1 (<code>VICTORY_FILL_TITLE=1</code>, S4) sem efeito; E2–E4 (S5, S5b) reduziram os picos e viraram a nova base. Próximo: o build <code>engine-v2-diag</code> (F1) e as mudanças de código K1–K7, uma por vez, começando por K2–K4.</li>
    <li><b>Medir a sobreposição do quadro com PIX</b> (N1, 12.3) e testar dois quadros em voo / fila de cópia separada para a cópia de volta.</li>
    <li><b>Cortar RAM</b> (N3/N9): heap sobre a seção para janelas só-leitura (H14), depois <code>GPU_UPLOAD</code> com ReBAR se sobrar VRAM.</li>
    <li><b>Heap de descritores</b> (N5, M10): consultar o tier e o limite real; sub-alocar.</li>
    <li><b>Rebaixar os 2 programas wave64 para wave32</b> (N4, M5).</li>
    <li><b>FSR</b> (M9): loader DX12 com FSR 3, já que FSR 4 não é esperado em RTX 30.</li>
    <li><b>Instrumentar <code>0x218</code>/<code>0x1c8</code></b> (M2) e manter P14 desligado (V-H1).</li>
    <li><b>Agility no Windows 10</b>, emulação de mesh opcional e relatórios no formato de <code>_TEMPLATE.md</code>.</li>
  </ol>
  </div>
<div class="col">
  </div>

## 10. Conclusão {#concl}

<div class="col">
  <p><b>Q1.</b> A via NVIDIA roda bem porque o hardware RTX cobre em silício quase tudo que falta à Polaris. <b>Q2.</b> Nas duas placas, uma parte grande do quadro é da camada: 266–487 ms sem shaders na RX 550; 37,9 ms de preparo e 17,1 ms de cópia de volta contra 25,7 ms de GPU na RTX. A cena preta não é falta de luz nem exposição fechada: o fator de lux sai 0 por causa de uma view com formato errado (4.14). <b>Q3.</b> Da via NVIDIA vêm junção de indiretos, thread de envio, cache e pulo de vídeos; da via AMD vão emulação de mesh, Agility no Windows 10, memclass e a correção do cache. <b>Q4.</b> As perguntas de maior valor têm fonte pública e experimento no título; a pesquisa desta revisão achou APIs públicas para abrir a memória do jogo como heap sem cópia e para trocar o FSR do título pelo de PC.</p>
  <p>Para os dois lados vale o mesmo ataque: medir a camada, tirar a memória duplicada e colocá-la no lugar certo, e corrigir o cache. Na RX 550 isso leva a 2–3 fps. Numa RTX, pode separar os ~14 fps de hoje do que o hardware permite.</p>
</div>
<div class="col">
  </div>

## 13. Decisão de hardware {#hw}

<div class="col">
  <p>Vários muros da RX 550 são de capacidade: sem mesh shaders (35% dos shaders do título), sem Resizable BAR, 2 GB de VRAM para ~2,75 GB de uso. A RTX 3060 Ti confirma o que o estudo inteiro apontava: numa placa que atende os requisitos, o jogo roda (~14 fps) e o que sobra é custo da camada, de memória do PC e de HLE. A RX 550 continua útil como banco de prova da camada (o que é barato lá é barato em qualquer placa) e do caminho sem mesh shaders. O experimento decisivo para jogabilidade é a otimização da camada numa placa com mesh shaders, ReBAR e 8 GB ou mais (RDNA 2/3 ou RTX), e mais RAM no PC da RTX: com 15,7 GB, a paginação já é o limite de estabilidade. <span class="ev i">Inferido</span></p>
  </div>
<div class="col">
  </div>
