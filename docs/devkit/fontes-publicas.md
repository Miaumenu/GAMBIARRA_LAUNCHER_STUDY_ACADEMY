---
title: Fontes públicas por problema
---

# Fontes públicas por problema

Esta página reúne o mapa de fontes públicas (seção 7 do estudo) e o levantamento item a item da parte pública do Xbox GDK (seção 12). A visão geral do devkit está em [Devkit: Xbox GDK](/devkit/).

## 7. Mapa de fontes públicas para as perguntas em aberto {#mapa}

<div class="col">
  <p>Cada incerteza sobre o comportamento do console fica ligada a uma fonte pública que responde o lado PC e a um experimento no próprio título que responde o lado console. Ordem: quanto da incerteza a resposta elimina, vezes o ganho medido.</p>
  <div class="note amd"><strong>Regra de procedência.</strong> Os headers do GXDK (D3D12.X) são <i>All Rights Reserved</i> e distribuídos sob contrato. Nada deles entra no projeto, nem copiado nem parafraseado. A parte PC (GRDK) é pública, mas não traz <code>xmem.h</code>; a semântica do XMem fica para a observação em runtime.</div>
</div>
<div class="wide">
  <div class="tbl"><table>
    <thead><tr><th>#</th><th>Pergunta</th><th>Fonte pública (lado PC)</th><th>O que ela responde</th><th>Experimento no título</th><th>Lado</th></tr></thead>
    <tbody>
      <tr><td>M1</td><td>Bits de <code>XMemVirtualAlloc</code>, em especial <code>0x20000</code></td><td>D3D12: tipos de heap e propriedades de página; <code>OpenExistingHeapFromFileMapping</code>/<code>FromAddress1</code> (DirectX-Headers).</td><td>Para onde cada classe vai no PC; e que a memória do jogo pode virar heap sem cópia.</td><td>memclass: por classe, quem escreve, quem lê e se a CPU relê.</td><td><span class="side both">Ambos</span></td></tr>
      <tr><td>M2</td><td>Slots <code>0x1c8</code>/<code>0x218</code> e PSO serializado</td><td>D3D12: <code>ID3D12PipelineLibrary</code>, <code>D3D12_CACHED_PIPELINE_STATE</code>, pipeline state stream. Ghidra.</td><td>Blob de PSO é opaco e por driver: recompilar do shader, nunca reaproveitar o blob.</td><td>Logar argumentos, chamador e primeiros bytes de cada bloco (4 blocos no <code>0x218</code>, 6 no <code>0x1c8</code>).</td><td><span class="side both">Ambos</span></td></tr>
      <tr><td>M3</td><td>Comandos indiretos e <code>DispatchMeshX</code></td><td>DirectX-Specs: Indirect Drawing; Mesh Shader.</td><td>Regras do PC para fundir chamadas no <code>merge.rs</code> e dimensionar o anel.</td><td>Ligar os contadores do <code>merge.rs</code>; ajustar <code>MESH_SCRATCH_MB</code> pelo pico.</td><td><span class="side both">Ambos</span></td></tr>
      <tr><td>M4</td><td>Aliasing (27 ms/quadro na RX 550; 1,4 ms na RTX)</td><td>D3D12: memory aliasing; DirectX-Specs: Enhanced Barriers.</td><td>Quando uma barreira de aliasing basta, sem cópia.</td><td>Detectar destino sobrescrito por inteiro antes da primeira leitura.</td><td><span class="side both">Ambos</span></td></tr>
      <tr><td>M5</td><td>Tamanho de onda e escalarização</td><td>DirectX-Specs SM 6.6 (<code>WaveSize</code>); <code>WaveLaneCountMin/Max</code> em <code>D3D12_FEATURE_DATA_D3D12_OPTIONS1</code>; DXC; ISA GCN/RDNA; RGA. Sample DynamicLOD (shader que lê <code>WaveGetLaneCount()</code>).</td><td>Custo de cada binário traduzido; como escrever código agnóstico ao tamanho de onda.</td><td>RGA nos 190 candidatos (H3). Na RTX, rebaixar os 2 programas wave64 (N4).</td><td><span class="side amd">AMD</span> <span class="side nv">NVIDIA</span></td></tr>
      <tr><td>M6</td><td>Timestamps de GPU e resolução dinâmica</td><td>D3D12: timestamp query heaps, <code>GetTimestampFrequency</code>, <code>GetClockCalibration</code>.</td><td>Como produzir tempos reais na unidade certa.</td><td>Ghidra: onde o título lê os quatro timestamps e escolhe a resolução interna.</td><td><span class="side both">Ambos</span></td></tr>
      <tr><td>M7</td><td>BVH próprio do título</td><td>DirectX-Specs: DXR; ISA RDNA 2.</td><td>Equivalente DXR numa RTX.</td><td>Documentar a saída da DLL real do construtor numa placa capaz.</td><td><span class="side nv">NVIDIA</span></td></tr>
      <tr><td>M8</td><td><code>RDPRU</code>, <code>MONITORX/MWAITX</code></td><td>AMD64 Architecture Programmer's Manual, vols. 2 e 3.</td><td>Semântica exata.</td><td>Valores que o título compara; custo no Intel (H9).</td><td><span class="side both">Ambos</span></td></tr>
      <tr><td>M9</td><td>DLLs de console de FidelityFX e Bink</td><td>FidelityFX SDK 2.4.0 (MIT para código e headers); <code>ffx_api_xbox.h</code> e sample AMD_FSR no Xbox-GDK-Samples (MIT). Bink não tem especificação pública.</td><td>Contrato do loader, backend Xbox × DX12, escolha de FSR 3 (4.10).</td><td>Encaminhar o loader do título para o loader DX12; contar "FSR4 FAILED".</td><td><span class="side both">Ambos</span></td></tr>
      <tr><td>M10 <span class="new">NOVO</span></td><td>Limite do heap de descritores (N5)</td><td>DirectX-Headers: <code>D3D12_MAX_SHADER_VISIBLE_DESCRIPTOR_HEAP_SIZE_TIER_1/2 = 1000000</code>; sample SimpleDynamicResources (<code>ResourceDescriptorHeap[]</code>); DirectXTK12 <code>DescriptorHeap.h</code>.</td><td>No tier 3 não há constante fixa: o limite é do driver.</td><td>Consultar <code>ResourceBindingTier</code>; tentar criar heap &gt; 1.000.000; senão, sub-alocar e reciclar vistas.</td><td><span class="side both">Ambos</span></td></tr>
      <tr><td>—</td><td>GXDK / D3D12.X do pacote GDKX</td><td colspan="3">Excluído: proprietário, <i>All Rights Reserved</i>. Não ler, não copiar, não parafrasear.</td><td>—</td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 17.</b> Mapa de fontes. M1, M3, M4 e M10 atacam o piso da camada e a imagem; M6 deixa o jogo baixar a resolução sozinho; M2 e M9 atacam crashes. Fontes completas na Tabela 22.</p>
</div>
<div class="col">
  </div>

### 7.1 O que nenhuma fonte resolve

<div class="col">
  <p>Com todas as linhas respondidas, a RX 550 continuaria com 2 GB de VRAM para uma cena de ~3 GB, num PCIe ×8 e com ~1,2 TFLOPS. Estimativa: M1/H14, M3 e M4 reduziriam o piso da camada; M6 baixaria a resolução interna. Isso leva a 2–3 fps na abertura, não a jogabilidade. <span class="ev i">Inferido</span> Na RTX, o efeito relativo é maior: as linhas atacam crashes (M2, M9), CPU (M3) e imagem (M10, M7). <span class="ev s">Suposição</span></p>
</div>
<div class="col">
  </div>

## 12. Fontes públicas por problema {#gdkx}

<div class="col">
  <p>Para cada problema medido na RTX (N1, N3/N9, N4, N5, N7, M2/M9) e na RX 550, esta seção aponta o material público que ajuda. Regra (2.5): nenhum material de console sob contrato entra no projeto. Cada item abaixo foi conferido no repositório público original, e só entra como "usar" o que foi achado lá.</p>
  </div>

### 12.1 Procedência: o que é público

<div class="col">
</div>
<div class="wide">
  <div class="tbl dense"><table>
    <thead><tr><th>Tema</th><th>Equivalente público achado</th><th>Decisão</th></tr></thead>
    <tbody>
      <tr><td>Graphics\PipelinedPostprocess</td><td><code>microsoft/Xbox-GDK-Samples</code>: <code>Samples/Graphics/PipelinedPostprocess</code> ("sobrepor o pós-processamento de um quadro com o começo do próximo")</td><td class="y">usar</td></tr>
      <tr><td>Graphics\FramePacing</td><td>Mesmo repositório, <code>Samples/Graphics/FramePacing</code>. Parte do conteúdo é agendamento de quadro do Xbox.</td><td class="y">usar (só a parte PC)</td></tr>
      <tr><td>PIX on Windows</td><td>Instalador oficial da Microsoft (blog do PIX).</td><td class="y">instalar só da página oficial</td></tr>
      <tr><td>System\PIXCircularCaptureCombo</td><td><code>Samples/System/PIXCircularCaptureCombo</code> (captura circular com <code>PIXBeginCapture</code>/<code>PIXEndCapture</code>)</td><td class="y">usar</td></tr>
      <tr><td>Tools\WPAProfiles</td><td><code>Samples/Tools/WPAProfiles</code> (perfis do Windows Performance Analyzer)</td><td class="y">usar</td></tr>
      <tr><td>ATGTK\PerformanceTimers</td><td><code>Kits/ATGTK/PerformanceTimers.cpp</code></td><td class="y">usar</td></tr>
      <tr><td>WinPixEventRuntime</td><td><code>microsoft/PixEvents</code></td><td class="y">usar</td></tr>
      <tr><td>System\SimpleDirectStorageCombo</td><td><code>Samples/System/SimpleDirectStorageCombo</code> (DirectStorage no Xbox, Desktop e Xbox One)</td><td class="y">usar (parte Desktop)</td></tr>
      <tr><td>DirectStorage</td><td><code>microsoft/DirectStorage</code> (samples, GDeflate)</td><td class="y">usar</td></tr>
      <tr><td>DirectXTK12 (<code>ResourceUploadBatch</code>, <code>GraphicsMemory</code>, <code>DescriptorHeap.h</code>)</td><td><code>microsoft/DirectXTK12</code> (também em <code>Kits/DirectXTK12</code> dos samples)</td><td class="y">usar</td></tr>
      <tr><td>IntroGraphics\SimpleDynamicResources</td><td><code>Samples/IntroGraphics/SimpleDynamicResources</code> (<code>ResourceDescriptorHeap[]</code>, SM 6.6)</td><td class="y">usar</td></tr>
      <tr><td>Graphics\VisibilityBuffer</td><td><code>Samples/Graphics/VisibilityBuffer</code></td><td class="y">usar</td></tr>
      <tr><td>Graphics\DynamicLOD</td><td><code>Samples/Graphics/DynamicLOD</code>; <code>Common.hlsli</code> usa <code>WaveGetLaneCount()</code></td><td class="y">usar</td></tr>
      <tr><td>DXC 1.8</td><td><code>microsoft/DirectXShaderCompiler</code></td><td class="y">usar</td></tr>
      <tr><td>Graphics\AMD_FSR</td><td><code>Samples/Graphics/AMD_FSR</code> (FSR 4.1.2 Full/Lite e FSR 3; loader por <code>LoadLibraryExW</code> + <code>ffxLoadFunctions()</code>)</td><td class="y">usar</td></tr>
      <tr><td>Kits\FidelityFX: <code>ffx_api_xbox.h</code></td><td><b>Achado público e idêntico em propósito</b>: <code>Kits/FidelityFX/api/include/xbox/ffx_api_xbox.h</code> e <code>.hpp</code> no Xbox-GDK-Samples, com cabeçalho MIT da AMD. Inclui headers de console (<code>d3d12_xs.h</code>) que não são públicos.</td><td class="p">usar o header público só como referência de contrato; não compilar contra ele no PC</td></tr>
      <tr><td>Kits\AMDTK</td><td><code>Kits/AMDTK</code> no Xbox-GDK-Samples; licenças por subpasta (<code>fidelityfx/LICENSE.txt</code>, backends dx12 e gdk)</td><td class="p">ler a licença de cada parte antes</td></tr>
      <tr><td>FidelityFX SDK (loader e upscaler dx12)</td><td><code>GPUOpen-LibrariesAndSDKs/FidelityFX-SDK</code>, AMD FSR SDK 2.4.0: <code>signedbin/amd_fidelityfx_loader_dx12.dll</code>, <code>amd_fidelityfx_upscaler_dx12.dll</code>; <code>api/include/ffx_api_loader.h</code></td><td class="y">usar; DLLs fornecidas pelo usuário</td></tr>
      <tr><td>Headers do GXDK (<code>d3d12_x.h</code> etc.)</td><td>Não públicos.</td><td class="x">não usar</td></tr>
      <tr><td>Samples de Unity, XSAPI, PlayFab</td><td>Públicos, mas de rede/serviços.</td><td>fora do escopo</td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 22.</b> Procedência verificada em 28/11/2026 em clones de <code>github.com/microsoft/Xbox-GDK-Samples</code> (commit de 06/11/2026), <code>github.com/GPUOpen-LibrariesAndSDKs/FidelityFX-SDK</code>, <code>github.com/microsoft/DirectXTK12</code>, <code>github.com/microsoft/DirectStorage</code>, <code>github.com/microsoft/PixEvents</code> e <code>github.com/microsoft/DirectX-Headers</code>. Todo código portado de fonte MIT leva o aviso de licença e o crédito no cabeçalho do módulo.</p>
</div>
<div class="col">
  </div>

### 12.2 Problema → fonte → mudança → medida

<div class="col">
</div>
<div class="wide">
  <div class="tbl dense"><table>
    <thead><tr><th>Problema</th><th>Fonte pública</th><th>O que ensina</th><th>Mudança no motor (atrás de interruptor)</th><th>Hipótese</th><th>Sucesso se</th></tr></thead>
    <tbody>
      <tr><td><b>N1</b> quadro serial (CPU 38 → GPU 26 → volta 17 ms)</td><td>PipelinedPostprocess; FramePacing; PIX; WinPixEventRuntime</td><td>Sobrepor o fim do quadro N com o começo do N+1 usando fila de compute e fences; marcar fases com eventos PIX.</td><td>Marcadores PIX em preparo, envio, cópia de volta; dois quadros em voo; cópia de volta numa fila própria com fence, consumida um quadro depois quando o título não lê na hora.</td><td>N1</td><td>ms mediano abaixo da soma das fases; "placa parada" menor; mesma imagem.</td></tr>
      <tr><td><b>N3/N9</b> RAM 19–20 GB em 15,7 GB; picos com paginação</td><td>DirectX-Headers (<code>OpenExistingHeapFromFileMapping</code>, <code>OpenExistingHeapFromAddress1</code>); DirectXTK12 <code>GraphicsMemory</code>/<code>ResourceUploadBatch</code>; WPAProfiles</td><td>A GPU pode ler a memória do jogo sem um segundo espelho; uploads num anel reaproveitado e liberado por fence.</td><td>Janelas só-leitura como heap sobre a seção (H14); anel de upload de tamanho fixo no lugar de blocos de 32–256 MB.</td><td>N3, N9, H14</td><td>RAM do motor &lt; 14 GB; picos &gt; 300 ms caem; páginas/s nos picos caem.</td></tr>
      <tr><td><b>N4</b> 2 programas wave64 sem tradução</td><td>DynamicLOD (<code>WaveGetLaneCount()</code>); DXC; DirectX-Specs SM 6.6</td><td>Código de onda escrito sem supor tamanho fixo.</td><td>No tradutor: emular uma onda de 64 com duas de 32, levando <code>WaveActive*</code>, <code>WaveReadLaneAt</code> e ballots para groupshared com barreira (o inverso do merge da RX 550).</td><td>N4</td><td>"não traduz" 2 → 0; draws dos passes voltam; imagem igual.</td></tr>
      <tr><td><b>N5</b> 1.245.184 vistas para 1.000.000</td><td>DirectX-Headers (constantes de tier); SimpleDynamicResources; DirectXTK12 <code>DescriptorHeap.h</code></td><td>Limite fixo só nos tiers 1 e 2; acesso direto ao heap em SM 6.6.</td><td>Consultar <code>ResourceBindingTier</code> e tentar heap maior; se recusado, sub-alocar e reciclar faixas de vistas por quadro.</td><td>N5, H11</td><td>0 leituras de slot nulo; menos texturas pretas.</td></tr>
      <tr><td><b>N7</b> ruído antes do upload de texturas</td><td>SimpleDirectStorageCombo; DirectStorage; <code>ResourceUploadBatch</code></td><td>Upload assíncrono com fence; o recurso só é usado depois da fence.</td><td>Manter a textura anterior ou um substituto neutro até a fence do upload; nunca expor memória não inicializada.</td><td>N7</td><td>Avisos "picked by index changed after its upload" → 0; fotos sem ruído.</td></tr>
      <tr><td><b>M2</b> slots <code>0x218</code>/<code>0x1c8</code></td><td>Nenhum sample; documentação D3D12 de pipeline state stream e pipeline library; Ghidra</td><td>Blobs são por driver; recompilar do shader.</td><td>Logar os blocos; reconstruir o pipeline a partir dos shaders do título.</td><td>H4</td><td>Chamadas resolvidas; sem fallback.</td></tr>
      <tr><td><b>M9</b> FSR recusado e "FSR4 FAILED"</td><td>AMD_FSR; <code>ffx_api_xbox.h</code>; FidelityFX SDK 2.4.0</td><td>Contrato do loader; backend Xbox × DX12; escolha de FSR 3 por versão.</td><td>Proposta de 4.10.</td><td>M9</td><td>"FSR4 FAILED" → 0; sem remendo de 8 fases; resolução interna menor estável.</td></tr>
      <tr><td><b>Cache 0 MB</b> (4.12)</td><td>Documentação de <code>CreatePipelineLibrary</code></td><td>O blob precisa viver tanto quanto a biblioteca.</td><td>Buffer próprio, arquivo temporário, troca no próximo início.</td><td>H13</td><td>2ª execução com ~0 draws sem pipeline; sem device removed.</td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 23.</b> Cada linha usa só fontes da Tabela 22 marcadas "usar".</p>
</div>
<div class="col">
  </div>

### 12.3 Ordem recomendada

<div class="col">
  <ol>
    <li><b>Medir com PIX (N1, N9).</b> Instalar o PIX on Windows pelo instalador oficial. Abrir o jogo pelo launcher, anexar o PIX ao processo do motor (<i>Attach</i>), escolher <i>Timing Capture</i> com tempos de GPU e de E/S de arquivos e capturar 10–20 s na cena da abertura. Na linha do tempo, ver as threads da CPU e as filas da GPU lado a lado e medir quanto o quadro é serial. Para os picos, gravar junto um traço do Windows Performance Recorder e abrir com os perfis do <code>WPAProfiles</code> (troca de contexto, faltas de página). Os marcadores do WinPixEventRuntime no motor dão nomes às fases.</li>
    <li><b>Sobrepor CPU e GPU</b> no padrão do PipelinedPostprocess (fila de compute + fences), atrás de interruptor.</li>
    <li><b>FidelityFX:</b> encaminhar o loader do título para o loader DX12 com FSR 3 (FSR 4 não é esperado em RTX 30 nem na RX 550).</li>
    <li><b>Memória:</b> heap sobre a seção para as janelas só-leitura (H14); depois anel de upload e upload pela GPU / DirectStorage para cortar a cópia de volta e a RAM.</li>
    <li><b>Descritores:</b> tier e limite reais; sub-alocação.</li>
  </ol>
  </div>

### 12.4 O que as fontes públicas não resolvem

<div class="col">
  <ul>
    <li>Pipeline a partir de blob (M2): não há sample.</li>
    <li>Paginação e residência no PC: não há sample público de memória para PC.</li>
    <li>Teto de 1.000.000 vistas e conversão wave64 → wave32: não há solução pronta; só os princípios da Tabela 23.</li>
    <li>Unity, XSAPI e PlayFab: rede e serviços, não gráficos.</li>
    <li>A falta de VRAM, de ReBAR e de potência da RX 550.</li>
  </ul>
  </div>
<div class="col">
  </div>
