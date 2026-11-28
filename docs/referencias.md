---
title: Referências, interruptores e glossário
---

# Referências, interruptores e glossário

## Referências {#refs}

<div class="col">
  <ol class="refs">
    <li>Estudo — via AMD (Radeon RX 550), rev. 2, 28/11/2026. <code>reports/hardware/estudo-via-amd-rx550.html</code>.</li>
    <li>Estudo — via NVIDIA, rev. 1, 28/11/2026. <code>reports/hardware/estudo-via-nvidia.html</code>.</li>
    <li>Investigação de renderização na RX 550, 27/11/2026.</li>
    <li>Investigação e pontos de ataque, 28/11/2026 (<code>investigacao-e-ataque-2026-11-28.md</code>), e estudo "O que o fork Belobug-AMD-a-publier tem para nós", 28/11/2026.</li>
    <li>Radeon RX 550 — execução de 26–27/11/2026 e README de relatórios de hardware.</li>
    <li>Tracker de testes na RTX 3060 Ti, logs <code>fase2-*.log</code> e <code>tracker/sessoes.csv</code>, 28/11/2026.</li>
    <li><a href="https://github.com/Rafa23xz/AconteseNvidia/releases">Rafa23xz/AconteseNvidia</a>; <a href="https://github.com/trustno1-coder/VIctory-NVIDIA">trustno1-coder/VIctory-NVIDIA</a>; <a href="https://github.com/CuteBooty/victory-8gb">CuteBooty/victory-8gb</a>; <a href="https://github.com/avatarmanz/VIctory-7900XTX">avatarmanz/VIctory-7900XTX</a>; <a href="https://github.com/ZigZagBoi1/ScarlettPort">ZigZagBoi1/ScarlettPort</a>; <a href="https://github.com/dazacode/vilauncher">dazacode/vilauncher</a>; <a href="https://github.com/isaac-btw/AmericasLauncher">isaac-btw/AmericasLauncher</a>.</li>
    <li><a href="https://github.com/microsoft/Xbox-GDK-Samples">microsoft/Xbox-GDK-Samples</a> (MIT): PipelinedPostprocess, FramePacing, AMD_FSR, SimpleDynamicResources, VisibilityBuffer, DynamicLOD, SimpleDirectStorageCombo, PIXCircularCaptureCombo, WPAProfiles, <code>Kits/FidelityFX/api/include/xbox/ffx_api_xbox.h</code>.</li>
    <li><a href="https://github.com/GPUOpen-LibrariesAndSDKs/FidelityFX-SDK">GPUOpen-LibrariesAndSDKs/FidelityFX-SDK</a>, AMD FSR SDK 2.4.0.</li>
    <li><a href="https://github.com/microsoft/DirectX-Headers">microsoft/DirectX-Headers</a> (<code>d3d12.idl</code>: <code>ID3D12Device3</code>, <code>ID3D12Device13</code>, constantes de heap de descritores, <code>GPUUploadHeapSupported</code>).</li>
    <li><a href="https://learn.microsoft.com/windows/win32/direct3d12/">Documentação do Direct3D 12</a> (pipeline library, aliasing, heaps, timestamps); <a href="https://microsoft.github.io/DirectX-Specs/">DirectX-Specs</a>.</li>
    <li><a href="https://github.com/microsoft/DirectXTK12">microsoft/DirectXTK12</a>; <a href="https://github.com/microsoft/DirectStorage">microsoft/DirectStorage</a>; <a href="https://github.com/microsoft/PixEvents">microsoft/PixEvents</a>; <a href="https://devblogs.microsoft.com/pix/download/">PIX on Windows — download oficial</a>.</li>
    <li><a href="https://github.com/microsoft/DirectXShaderCompiler">microsoft/DirectXShaderCompiler</a>; <a href="https://gpuopen.com/rga/">Radeon GPU Analyzer</a>; <a href="https://gpuopen.com/amd-isa-documentation/">manuais de ISA da AMD</a>; <a href="https://github.com/NationalSecurityAgency/ghidra">Ghidra</a>.</li>
    <li><a href="https://www.amd.com/en/support/downloads/drivers.html/graphics/radeon-600-500-400/radeon-rx-500-series/radeon-rx-550.html">AMD — drivers da Radeon RX 550</a>, 27/11/2026.</li>
    <li>PDF "Crash do VIctory com FSR4 na RTX 4060", 27/11/2026. <span class="ev t">Terceiros</span></li>
    <li>"Redução de RAM por configuração: menos travadas, mesmo fps" (sessões S5 e S5b), 28/11/2026; logs <code>acontese/dados/logs/fase2-20261128-*-{S1-base-rtx,S3-picos,S4-fill-title,S5-menos-ram,S5b-menos-ram}.log</code> e <code>*.memoria.csv</code>; <code>ESTUDO-MELHORIAS-MOTOR.md</code>; <code>ARTIGO-OBSERVACOES-RTX.md</code>.</li>
    <li>"A cutscene preta e o fator de compressão de lux: estudo acadêmico de um diagnóstico de renderização", 28/11/2026; <code>reports/hardware/comparacao-belobug-a-publier-2026-11-28.md</code>; fork <code>crates/victory-gpu/src/lightprobe.rs</code> (cabeçalho e linhas 44–46).</li>
    <li>Estudo de melhorias no motor (VIctory / AconteseNvidia 0.2.4), máquina RTX, 28/11/2026: sessões S1–S3 e leitura do código-fonte em <code>AconteseNvidia-0.2.4/crates</code>.</li>
    <li>Fork <code>VIctory-Belobug-AMD-a-publier</code>, cópia local lida como referência em 28/11/2026 (GPL-3.0): <code>lightprobe.rs</code>, <code>port*.rs</code>, <code>descriptor_sites.rs</code>, <code>fidelityfx.rs</code>, <code>external.rs</code>, <code>resolution.rs</code>, <code>texlate.rs</code>, <code>texstore.rs</code>. <span class="ev t">Terceiros</span></li>
  </ol>
  </div>

## Apêndice A. Interruptores citados

<div class="col">
</div>
<div class="wide">
  <div class="tbl"><table>
    <thead><tr><th>Variável</th><th>Função</th></tr></thead>
    <tbody>
      <tr><td><code>GAMBIARRA_MESH_EMULATION</code> / <code>_MESH_SCRATCH_MB</code> / <code>_MESH_RACY</code></td><td>Emulação de mesh; tamanho do anel; sem barreiras (diagnóstico).</td></tr>
      <tr><td><code>GAMBIARRA_RENDER_SIZE=LxA</code></td><td>Resolução interna; remenda o jitter do FSR com 8 fases.</td></tr>
      <tr><td><code>GAMBIARRA_DISPLAY_MODE</code> / preset <code>display_size</code></td><td>Tamanho de saída visto pelo título.</td></tr>
      <tr><td><code>GAMBIARRA_TEXTURE_BUDGET_MB</code>, <code>_TEXTURE_MAX</code>, <code>_TEXTURE_POOL</code></td><td>Orçamento, corte e pool de texturas.</td></tr>
      <tr><td><code>GAMBIARRA_SKIP_PASSES</code>, <code>_NEUTRAL_PASSES</code></td><td>Escada de cortes; saída neutra sem travar.</td></tr>
      <tr><td><code>GAMBIARRA_GPU_TIMING</code> + <code>_D3D12_DRED</code></td><td>Tempo por comando na GPU.</td></tr>
      <tr><td><code>GAMBIARRA_WINDOWS_BAR_MB</code>, <code>_CARD_WINDOWS_MB</code>, <code>_CARD_BUFFERS_MB</code></td><td>Janelas em <code>GPU_UPLOAD</code>; janelas em heap default; cópias de buffer na placa.</td></tr>
      <tr><td><code>GAMBIARRA_MERGE_WAVE32</code></td><td>Junta dois grupos wave32 (desligado; piora).</td></tr>
      <tr><td><code>GAMBIARRA_BVH_BUILDER</code>, <code>_AMBIENT</code>, <code>_AMBIENT_SHADE</code>, <code>_AMBIENT_TINT</code>, <code>_AMBIENT_FILE</code></td><td>Construtor de BVH; fallback de iluminação de tela.</td></tr>
      <tr><td><code>GAMBIARRA_KEYS</code>, <code>_KEYS_FILE</code></td><td>Entrada fixa por pad virtual (sequência corrigida em 4.11).</td></tr>
      <tr><td><code>GAMBIARRA_CAPTURE</code>, <code>_CAPTURE_WORLD</code>, <code>_CAPTURE_FRAMES=a,b,c</code></td><td>Capturas; imagem final em quadros exatos.</td></tr>
      <tr><td><code>GAMBIARRA_DUMP_TARGETS</code>, <code>_PRESENT_TARGET</code></td><td>Inspecionar alvos de renderização (só RTV).</td></tr>
      <tr><td><code>GAMBIARRA_WALLS_TRACE=1</code>, <code>_CLAMP_EXPOSURE=&lt;max&gt;</code></td><td>Log dos read-backs pequenos; clamp de luminância/exposição.</td></tr>
      <tr><td><code>GAMBIARRA_LIGHT_PROBE=&lt;csv&gt;</code>, <code>_FORCE_LUX=&lt;float&gt;</code>; opção <code>--unimplemented zero</code></td><td>Probe de exposição e lux (uma linha por quadro); fator de lux forçado, só diagnóstico (4.14).</td></tr>
      <tr><td><code>GAMBIARRA_LIBRARY_HANDLE=0</code>, <code>_LIBRARY_MAP=0</code></td><td>Mitigações do cache de pipelines (4.12).</td></tr>
      <tr><td>memclass (<code>memory by class</code>), <code>window_cover_by_written</code></td><td>Divisão da memória pela proteção declarada e das janelas por "a GPU escreve?".</td></tr>
      <tr><td><code>GAMBIARRA_SHADER_OPT</code> (máscara 63), <code>GAMBIARRA_CACHE_DIR</code>, <code>GAMBIARRA_LOG</code>, <code>GAMBIARRA_D3D12_DEBUG</code>, <code>GAMBIARRA_GPU_LOAD_MS</code></td><td>Otimizador do tradutor; cache fora do checkout; nível de log; debug layer; carga de GPU falsa para a resolução dinâmica (diagnóstico).</td></tr>
      <tr><td><code>GAMBIARRA_WC_KEEPS</code>, <code>GAMBIARRA_WC_ON_CARD_MB</code></td><td>Propostos (Fases 2 e 3), ainda não implementados.</td></tr>
      <tr><td><code>VICTORY_INDIRECT_MERGE</code>, <code>_LAND_ASIDE</code>, <code>_PRELUDE_AHEAD</code>, <code>_LIST_CLOSED_POOL</code>, <code>_SKIP_BINK</code></td><td>Via NVIDIA, candidatos a porte.</td></tr>
      <tr><td><code>VICTORY_LIGHT_PROBE</code>, <code>_LIGHT_PROBE_LUX</code>, <code>_PORT_CONSTANTS</code>, <code>_PORT_DESCRIPTORS</code>, <code>_PORT_CBV</code>, <code>_PORT_JOURNAL</code>, <code>_RENDER_SCALE</code>, <code>_RESOLUTION</code>, <code>_OUTPUT</code>, <code>_TEXTURE_STORE</code>, <code>_KBM_*</code>, <code>_MOUSE_SENS</code>, <code>_MOUSE_INVERT_Y</code>, <code>_TITLE_FPS</code>, <code>_FRAME_INTERVAL_MS</code>, <code>_METER_THREAD</code>, <code>_WAVE_DUMP</code>, <code>_MEMORY_CATEGORIES</code></td><td>Fork Belobug-AMD-a-publier (5.5), candidatos a porte.</td></tr>
      <tr><td><code>VICTORY_FILL_TITLE</code>, <code>_WINDOW_KB</code>, <code>_WINDOW_TAILS</code>, <code>_SNAPSHOT_POOL</code>, <code>_DSTORAGE_STAGING_MB</code>, <code>_RELAY</code>, <code>_CARD_SPANS</code>, <code>_TIMELINE</code>, <code>_MEMORY_MAP</code>, <code>_THIN_GATE</code>, <code>_WC_NO_BACK</code></td><td>Estudo de melhorias no motor (11.6). <code>WC_NO_BACK</code> sem tamanho mínimo: não usar.</td></tr>
      <tr><td><code>VICTORY_TEXTURE_ROOM_PERCENT</code>, <code>_CARD_ROOM_FOR_TARGETS_MB</code>/<code>_SETTLE_MS</code>, <code>_CARD_COMPARE_EVERY</code> (P14), <code>_NO_SHADOWS</code>, <code>_KEYS_FILE</code>, <code>_AB</code>, <code>_ASYNC_SUBMIT</code>, <code>_SYNC_FINE</code>, <code>_SKIP_PIPELINES</code>, <code>_LEAVE_OUT</code></td><td>Usados no tracker da RTX.</td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela A1.</b> Os interruptores de diagnóstico de 28/11 nascem desligados e estão em <code>origin/main</code>.</p>
</div>
<div class="col">
  </div>

## Apêndice B. Glossário

<div class="col">
  <ul>
    <li><b>Camada:</b> o software de compatibilidade (HLE, tradutor, back-end D3D12).</li>
    <li><b>Janela:</b> espelho, num upload heap do PC, de uma faixa da memória do jogo que a GPU lê.</li>
    <li><b>Seção (file mapping):</b> memória do Windows criada com <code>CreateFileMappingW</code> e mapeada com <code>MapViewOfFile3</code>; é de onde vêm as janelas.</li>
    <li><b>Write-watch:</b> rastreamento do Windows das páginas que a CPU escreveu.</li>
    <li><b>Upload / default / readback:</b> heaps D3D12: RAM legível pela GPU, VRAM, RAM para a GPU escrever e a CPU ler.</li>
    <li><b>ReBAR / <code>GPU_UPLOAD</code>:</b> VRAM mapeada inteira para a CPU escrever direto.</li>
    <li><b>Slot nulo:</b> descritor vazio; um shader que lê ali recebe zeros (textura preta).</li>
    <li><b>Fence:</b> marca que a GPU sinaliza ao terminar um trabalho; a CPU espera por ela antes de reutilizar a memória.</li>
    <li><b>TDR:</b> o Windows reinicia a GPU que parou de responder.</li>
    <li><b>Wave32 / wave64:</b> número de lanes que executam juntas.</li>
    <li><b>Escalarização:</b> o compilador executar uma vez por onda o que é igual em todas as lanes.</li>
    <li><b>Procedência:</b> origem e licença de cada informação; o projeto só aceita fontes públicas e observação própria.</li>
  </ul>
  <footer class="end">Trabalho desta IA (Claude), escrito a pedido do usuário a partir dos documentos do projeto e de fontes públicas conferidas em 28/11/2026. Nenhum dump, telemetria ou material sob NDA foi usado. Licença do projeto: GPL-3.0.</footer>
</div>
