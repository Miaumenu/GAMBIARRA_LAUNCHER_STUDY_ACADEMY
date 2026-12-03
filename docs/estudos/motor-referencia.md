---
title: Motor de referência e ecossistema
---

# Motor de referência e ecossistema

## 5.1 Origem, licença e versões

<div class="col">
</div>
<div class="wide">
  <div class="tbl"><table>
    <thead><tr><th>Repositório</th><th>Papel</th><th>Dados públicos (28/11/2026)</th></tr></thead>
    <tbody>
      <tr><td><code>trustno1-coder/VIctory-NVIDIA</code></td><td>Upstream da via NVIDIA.</td><td>~4.431 estrelas. Declara Series X em 2560×1440 com DLSS, ~26–30 fps numa RTX 5070, geração de quadros 2×–6×, menu F1, painel F3. <span class="ev t">Terceiros</span></td></tr>
      <tr><td><code>Rafa23xz/AconteseNvidia</code></td><td>Fork com launcher nativo, DLSS/FG, preparo de shaders, atualização assinada.</td><td>Releases v0.2.0–v0.2.4. Exige Windows 11, RTX e título 1.0.2.1. É o motor usado na RTX 3060 Ti (seção 11).</td></tr>
      <tr><td><code>CuteBooty/victory-8gb</code></td><td>Fork para modo Series S em NVIDIA de 8 GB.</td><td>Só código, GPL-3.0-or-later.</td></tr>
      <tr><td><code>Belobug/VIctory-Belobug-AMD</code></td><td>Fork AMD.</td><td>HTTP 404 na data. Já portados dele: <code>TEXTURE_MAX</code>, <code>PRESENT_TARGET</code>, <code>AMBIENT_TINT</code>/<code>_FILE</code>, <code>KEYS_FILE</code>. GPL-3.0.</td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 11.</b> Ecossistema do runtime. Portar trechos exige manter aviso de licença e crédito. Os arquivos da via NVIDIA já registram crédito em cadeia: <code>bink.rs</code> credita C-GDev e o victory-8gb; <code>fidelityfx.rs</code> credita o fork DexNom/VIctory.</p>
</div>
<div class="col">
  </div>

## 5.2 Por que roda bem em RTX (Q1)

<div class="col">
  <p>A diferença é sobretudo de hardware (Tabela 2). Mas a camada tem um custo próprio (degrau 4 na RX 550), e a RTX 3060 Ti mostra esse custo também lá: dos 70,8 ms de um quadro, 37,9 ms são preparo na CPU e 17,1 ms cópia de volta, contra 25,7 ms de GPU (seção 11). <span class="ev m">Medido</span></p>
  </div>

## 5.3 Componentes e portabilidade (Q3)

<div class="col">
</div>
<div class="wide">
  <div class="tbl"><table>
    <thead><tr><th>Componente deles</th><th>O que faz</th><th>Serve na RX 550?</th><th>Prioridade</th></tr></thead>
    <tbody>
      <tr><td><code>gpu/src/indirect/merge.rs</code> (389 linhas)</td><td>Junta uma sequência de <code>ExecuteIndirect</code> de um registro num só de vários registros (<code>VICTORY_INDIRECT_MERGE=1</code>).</td><td class="y">Sim. ~1.500 indiretos/quadro.</td><td>1</td></tr>
      <tr><td>Thread de envio (<code>VICTORY_LAND_ASIDE</code>, <code>PRELUDE_AHEAD</code>, <code>LIST_CLOSED_POOL</code>)</td><td>Tira da thread de envio o reset/devolução de listas, o prelúdio e o fechamento.</td><td class="y">Sim. Temos <code>GAMBIARRA_THIN</code> e <code>GAMBIARRA_ASYNC_SUBMIT</code>, não estes três.</td><td>2</td></tr>
      <tr><td><code>pipeline/src/cache.rs</code> + preparo</td><td>Converte e guarda shaders antes de jogar.</td><td class="y">Sim; comparar com a correção de 4.12.</td><td>3</td></tr>
      <tr><td><code>hle/src/modules/bink.rs</code> (<code>VICTORY_SKIP_BINK</code>)</td><td>Termina vídeos que não repetem no primeiro quadro.</td><td class="y">Sim.</td><td>4</td></tr>
      <tr><td><code>hle/src/modules/fidelityfx.rs</code></td><td>Camada na frente do FidelityFX do título.</td><td class="p">Base para a proposta de 4.10.</td><td>—</td></tr>
      <tr><td><code>gpu/src/streamline/</code>, <code>fsr.rs</code></td><td>DLSS/FG via Streamline; FSR 3 FG com DLLs assinadas na pasta do usuário.</td><td class="p">FSR 3 sim; DLSS não.</td><td>—</td></tr>
      <tr><td><code>gpu/src/host/two_queues.rs</code>, <code>menu.rs</code>, <code>font.rs</code></td><td>Plano de segunda fila; menu F1 e painel F3.</td><td class="p">Diagnóstico.</td><td>baixa</td></tr>
      <tr><td><code>gpu/src/heap_marks.rs</code>, <code>port.rs</code>, <code>external.rs</code></td><td>Marcas no heap de descritores, portabilidade, integração externa.</td><td class="p">Avaliar caso a caso; ver os equivalentes do Belobug (5.5).</td><td>—</td></tr>
      <tr><td><code>hle/src/modules/gameinput/dualsense.rs</code>, <code>dsp/convolve.rs</code></td><td>Controle DualSense; convolução de áudio.</td><td class="p">Não afeta o problema atual.</td><td>—</td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 12.</b> Componentes da via NVIDIA. Todo porte cita arquivo e autor e passa por <code>cargo xtask policy</code>.</p>
  <div class="tbl"><table>
    <thead><tr><th>Componente da via AMD</th><th>Valor para a via NVIDIA</th></tr></thead>
    <tbody>
      <tr><td>Emulação de mesh via compute</td><td>GPUs NVIDIA sem mesh shaders (Pascal, GTX 16xx).</td></tr>
      <tr><td>Agility SDK no Windows 10 (<code>agility.rs</code>)</td><td>Remove o requisito de Windows 11.</td></tr>
      <tr><td>memclass, <code>window_cover_by_written</code></td><td>Mede quanto da memória espelhada é só-leitura (base de H14 e M1).</td></tr>
      <tr><td>Escada de cortes, <code>NEUTRAL_PASSES</code></td><td>Separa custo da camada de custo do jogo (N6).</td></tr>
      <tr><td>Merge wave32→64 (negativo na RX 550)</td><td>O mesmo tipo de transformação, no sentido inverso, resolve N4.</td></tr>
      <tr><td>Correção do cache de pipelines (4.12)</td><td>Se o motor deles também mapeia o arquivo, o mesmo device removed pode ocorrer.</td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 13.</b> O que a via AMD devolve.</p>
</div>
<div class="col">
  </div>

## 5.4 Launchers e projetos irmãos

<div class="col">
</div>
<div class="wide">
  <div class="tbl"><table>
    <thead><tr><th>Projeto</th><th>O que é</th><th>O que interessa</th></tr></thead>
    <tbody>
      <tr><td>VILauncher (<code>dazacode/vilauncher</code> v1.1.0)</td><td>Launcher Tauri/Rust para runners VIctory; fork do Mandyhub. Gerencia runners, não é runtime.</td><td>Add-on "memory stack" (patches de memória por manifesto JSON, numa branch <code>vilauncher/&lt;id&gt;</code> do projeto alvo): conteúdo ainda não localizado; comparar com as Fases 1–3. Mensagem que liga recusa de SM 6.6 ao Agility SDK; correção de hash do Agility; 24 teclas de controle (já temos <code>FALLBACK_BUTTONS</code>).</td></tr>
      <tr><td>AmericasLauncher (<code>isaac-btw/AmericasLauncher</code>)</td><td>Launcher C# com UI de runners e dependências por winget.</td><td>Só ideias de design para um launcher visual (hoje <code>apps/gambiarra-launcher/</code> é placeholder).</td></tr>
      <tr><td>ScarlettPort (<code>ZigZagBoi1/ScarlettPort</code>)</td><td>Outra camada Xbox Series em Rust, com launcher.</td><td>Só design: cache e pré-compilação ajudam a preparação, não garantem fps; medir p95.</td></tr>
      <tr><td>VIctory-7900XTX (<code>avatarmanz</code>)</td><td>Fork para Radeon de topo.</td><td>Separar custo da thread de envio do tempo de GPU; imagem correta antes de comparar desempenho.</td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 14.</b> Projetos sem licença não podem ter código copiado; servem só como referência de ideias.</p>
</div>
<div class="col">
  </div>

## 5.5 O fork Belobug-AMD-a-publier

<div class="col">
  <p>Cópia local do fork <code>VIctory-Belobug-AMD-a-publier</code>, lida como referência e não executada. Ele mira a via AMD, o mesmo alvo nosso, e é GPL-3.0: dá para adaptar mantendo crédito e a mesma licença. Todo porte segue a regra: cabeçalho com arquivo e autor de origem, <code>VICTORY_</code> → <code>GAMBIARRA_</code>, GPL-3.0 e <code>cargo xtask policy</code>. As descrições abaixo são do próprio fork. <span class="ev t">Terceiros</span></p>
</div>
<div class="wide">
  <div class="tbl dense"><table>
    <thead><tr><th>Área</th><th>Módulo / interruptor deles</th><th>O que faz</th><th>O que temos</th><th>Para nós</th></tr></thead>
    <tbody>
      <tr><td>Cena preta</td><td><code>gpu/src/lightprobe.rs</code> (<code>VICTORY_LIGHT_PROBE=&lt;csv&gt;</code>, <code>VICTORY_LIGHT_PROBE_LUX</code>)</td><td>Grava por quadro: luminância média, exposição anterior, fator de lux na entrada e na saída e as médias do resolve/stand-in. Trata a view do programa de lux.</td><td><code>WALLS_TRACE</code>, <code>CLAMP_EXPOSURE</code>, <code>ambient.rs</code>; nada sobre o lux.</td><td class="y">Portado; confirmou o fator de lux 0 (4.14)</td></tr>
      <tr><td>Memória (port #1)</td><td><code>port.rs</code> (<code>VICTORY_PORT_CONSTANTS</code>)</td><td>O heap gráfico de 32 bits do título (uma das 5 <code>XMemVirtualAlloc</code>, achada em <code>+0x1e86440</code>) vira memória da própria placa.</td><td>memclass; <code>CARD_WINDOWS_MB</code>, <code>WINDOWS_BAR_MB</code> (bloqueados sem ReBAR).</td><td class="p">Estudar se há caminho sem ReBAR; comparar com H14</td></tr>
      <tr><td>Descritores (port #2)</td><td><code>port_descriptors.rs</code> (<code>VICTORY_PORT_DESCRIPTORS</code>), <code>descriptor_sites.rs</code></td><td>As escritas de descritores do título dizem quais slots mudaram; atualiza por página de heap alterada; rastreia os sítios.</td><td>Nada equivalente.</td><td class="y">Prioridade 3 (slot nulo, H11)</td></tr>
      <tr><td>Constantes (port #5)</td><td><code>port_cbv.rs</code> (<code>VICTORY_PORT_CBV</code>)</td><td>Constant buffers lidos pela placa onde o título os guarda (alinhamento de 16 bytes do console).</td><td>Cópias de buffer.</td><td class="p">Junto com o port #1</td></tr>
      <tr><td>Envio (port #7)</td><td><code>port_journal.rs</code> (<code>VICTORY_PORT_JOURNAL</code>)</td><td>Diário das últimas esperas da thread de envio.</td><td>Linhas de fps e copystat.</td><td class="p">Diagnóstico para N1/N2</td></tr>
      <tr><td>Upscaler</td><td><code>fidelityfx.rs</code>, <code>external.rs</code>, <code>resolution.rs</code> (<code>VICTORY_RENDER_SCALE</code>, <code>_RESOLUTION</code>, <code>_OUTPUT</code>)</td><td>Camada na frente do FidelityFX; trabalho do host gravado na lista do título no lugar de um do console (ex.: o upscaler do host); escala de render.</td><td><code>RENDER_SIZE</code> com remendo de 8 fases; DLL do upscaler recusada.</td><td class="y">Prioridade 4; base para a proposta de 4.10</td></tr>
      <tr><td>Texturas</td><td><code>texlate.rs</code>; <code>texstore.rs</code> (<code>VICTORY_TEXTURE_STORE=&lt;pasta&gt;</code>)</td><td>Latência de cada textura até aparecer; guarda em disco os níveis maiores das texturas transmitidas.</td><td><code>TEXTURE_MAX</code>, <code>TEXTURE_BUDGET_MB</code>, <code>HELD_LEVELS</code>.</td><td class="p"><code>texlate</code> mede N7; <code>texstore</code> é ideia nova</td></tr>
      <tr><td>Entrada e ritmo</td><td><code>VICTORY_KBM_*</code> (modo teclado e mouse), <code>_MOUSE_SENS</code>, <code>_MOUSE_INVERT_Y</code>, <code>_TITLE_FPS</code>, <code>_FRAME_INTERVAL_MS</code></td><td>Teclado e mouse como no jogo de PC; limite de fps.</td><td><code>FALLBACK_BUTTONS</code>, <code>KEYS</code>, <code>KEYS_FILE</code>.</td><td class="y">Prioridade 6: atravessar as telas de abertura sem roteirizar teclas (4.11)</td></tr>
      <tr><td>Diagnóstico</td><td><code>VICTORY_METER_THREAD</code>, <code>_WAVE_DUMP</code>, <code>_MEMORY_CATEGORIES</code></td><td>Medidor por thread; dump de shaders por tamanho de onda; categorias de memória.</td><td>memclass; <code>GPU_TIMING</code>.</td><td class="p"><code>WAVE_DUMP</code> ajuda em N4 e H3</td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 14b.</b> O que o fork tem para nós. Ordem de adoção: (1) <code>lightprobe.rs</code>; (2) view do programa de lux como textura; (3) <code>port_descriptors.rs</code>; (4) <code>fidelityfx.rs</code>/<code>resolution.rs</code>; (5) sistema de ports, se houver caminho sem ReBAR; (6) modo teclado e mouse.</p>
</div>
<div class="col">
  </div>
