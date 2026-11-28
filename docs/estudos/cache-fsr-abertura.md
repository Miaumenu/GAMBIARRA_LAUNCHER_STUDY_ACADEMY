---
title: Cache, FSR e telas de abertura
---

# Cache, FSR e telas de abertura

## 4.10 Caminho FidelityFX: crash FSR 4 e upscaler recusado

<div class="col">
  <p>Um PDF recebido descreve, numa RTX 4060, <code>DeserializeComputePipelineStateEx FAILED hr=0x80004001</code>, fallback para <code>NewBE</code> e access violation nula <span class="ev t">Terceiros</span>. No nosso checkout, <code>gpu/src/device.rs</code> tem stubs nos slots <code>0x1c8</code> e <code>0x218</code> (chamados de <code>title+0x2477578</code> e <code>title+0x24800d5</code>) que devolvem <code>E_NOTIMPL</code> com <code>out=null</code>. Na RTX 3060 Ti: 13 chamadas ao <code>0x218</code>, 16 ao <code>0x1c8</code> e 29 "FSR4 FAILED" por sessão (Painel E). A correspondência com <code>DeserializeComputePipelineStateEx</code> não está provada. <span class="ev s">Suposição</span></p>
  <p>O loader FidelityFX do pacote roda. Numa execução de 27/11 na RX 550, o upscaler chegou a carregar com 7 exports HLE, 79 pass-through e nenhum import ausente; o aviso de recusa aparece no fim daquele log, depois do crash, e falta confirmar se foi uma tentativa tardia. No estado atual, o upscaler <code>amd_fidelityfx_upscaler_xbox.dll</code> é recusado pela política de DLLs do host (<code>kernel.rs</code>, <code>HostPolicy::allows</code>), então o título fica sem a contagem de fases do jitter e dividia por zero com resolução interna abaixo da saída; o <code>GAMBIARRA_RENDER_SIZE</code> remenda com <code>quadro &amp; 7</code>. FSR real significa renderizar menos pixels e escalar de volta: ganho direto de GPU.</p>
  <div class="note"><strong>Achado da pesquisa <span class="new">NOVO</span>.</strong> O sample público <code>Samples/Graphics/AMD_FSR</code> do Xbox-GDK-Samples (MIT) e o header <code>Kits/FidelityFX/api/include/xbox/ffx_api_xbox.h</code> (MIT, AMD) descrevem o contrato que o título usa:
    <ul>
      <li>No Xbox, o título carrega <code>amd_fidelityfx_loader_xbox.dll</code>; no PC, o equivalente é <code>amd_fidelityfx_loader_dx12.dll</code>. <code>ffxLoadFunctions()</code> (<code>ffx_api_loader.h</code>) preenche <code>ffxCreateContext</code>, <code>ffxQuery</code>, <code>ffxDispatch</code>. O loader carrega o upscaler sozinho.</li>
      <li>Exports só do Xbox: <code>ffxXboxSetUseFsr4Lite</code> e <code>ffxXboxGetUseFsr4Lite</code>.</li>
      <li>O backend de Xbox é declarado com <code>ffxCreateBackendXboxDesc</code> (tipo <code>FFX_API_BACKEND_ID_XBOX</code>, sub-id 0x02), que carrega um <code>ID3D12Device*</code>; no PC o backend é o de DX12.</li>
      <li>O FSR 3 é escolhido listando provedores com <code>ffx::QueryDescGetVersions</code> e passando o id em <code>ffx::CreateContextDescOverrideVersion</code>.</li>
      <li>O FSR 4 exige os binários assinados; as tabelas de desempenho da AMD citam só Radeon RDNA 3/4 (INT8/FP8). Em RTX 30 e na RX 550 o FSR 4 não é esperado.</li>
    </ul>
    Proposta: em vez de liberar a DLL de console, o HLE expõe as funções do loader do título, encaminha para o <code>amd_fidelityfx_loader_dx12.dll</code> que o usuário põe numa pasta própria (como o <code>fsr.rs</code> da via NVIDIA), traduz o descritor de backend Xbox para DX12, trata <code>ffxXboxSetUseFsr4Lite</code> como nada a fazer e força o provedor FSR 3. Isso ataca ao mesmo tempo os "FSR4 FAILED", a divisão por zero e o remendo de 8 fases. <span class="ev s">Suposição</span></div>
  <p>Alternativas menores: um stub próprio de <code>ffxQuery</code> que devolva uma contagem de fases sã e faça só pass-through (sem upscale), mais limpo que o patch de bytes; ou comparar como Belobug e VILauncher tratam o FidelityFX. Não devolver sucesso com PSO falso nos slots <code>0x1c8</code>/<code>0x218</code>.</p>
  <p class="muted">Licença: os headers e o código do FidelityFX SDK são MIT; as DLLs assinadas têm licença própria da AMD (redistribuição só em binário, sem engenharia reversa). Por isso o usuário fornece as DLLs, e o projeto GPL não as embute.</p>
  </div>

## 4.11 Fluxo de abertura e a tela de Termos

<div class="col">
  <p>Capturando a imagem final em quadros exatos (<code>GAMBIARRA_CAPTURE_FRAMES</code>), viu-se que o jogo ficava preso na tela "Termos e Políticas": as duas caixas marcadas, mas o foco nunca chegava a "Confirmar". Com o save do prólogo, por isso, nunca se chegava ao gameplay. <span class="ev m">Medido</span></p>
  <p>O jogo lê o teclado como um gamepad virtual (<code>gameinput.rs</code>, <code>FALLBACK_BUTTONS</code> e <code>key_code</code>):</p>
</div>
<div class="wide">
  <div class="tbl"><table>
    <thead><tr><th>Tecla</th><th>Gamepad</th><th>Tecla</th><th>Gamepad</th></tr></thead>
    <tbody>
      <tr><td><span class="kbd">Enter</span></td><td>A (selecionar / confirmar)</td><td><span class="kbd">Esc</span></td><td>MENU</td></tr>
      <tr><td><span class="kbd">Backspace</span></td><td>B</td><td><span class="kbd">Tab</span></td><td>VIEW</td></tr>
      <tr><td><span class="kbd">↑</span> <span class="kbd">↓</span> <span class="kbd">←</span> <span class="kbd">→</span></td><td>D-pad</td><td><span class="kbd">X</span> <span class="kbd">Y</span></td><td>X / Y</td></tr>
      <tr><td><span class="kbd">Q</span> <span class="kbd">E</span></td><td>ombros</td><td><span class="kbd">F</span> <span class="kbd">H</span></td><td>clique dos analógicos</td></tr>
      <tr><td><span class="kbd">W</span><span class="kbd">A</span><span class="kbd">S</span><span class="kbd">D</span> / <span class="kbd">I</span><span class="kbd">J</span><span class="kbd">K</span><span class="kbd">L</span></td><td>analógico esquerdo / direito</td><td><span class="kbd">Z</span> <span class="kbd">C</span></td><td>gatilhos</td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 10.</b> Mapa teclado → gamepad confirmado no código.</p>
</div>
<div class="col">
  <p><b>O erro:</b> o layout dos Termos é [caixa 1, caixa 2, Confirmar]. A sequência marcava as duas caixas e parava na caixa 2; os Enters seguintes só desmarcavam e remarcavam a caixa 2. Faltava mais um <span class="kbd">↓</span> e um <span class="kbd">Enter</span>. A tentativa anterior com <code>78:Down,82:Enter</code> falhou por uma falha pontual no início da corrida, não por lógica. Sequência corrigida, com repetição por segurança de tempo:</p>
<pre>GAMBIARRA_KEYS=30:Enter,40:Enter,56:Enter,60:Down,64:Enter,68:Down,72:Enter,76:Down,80:Enter,120:Down,124:Enter,170:Down,174:Enter</pre>
  <p><b>Fluxo até o mundo</b>, com o pacote de saves completo: Termos → "Terminar de configurar?" → Avisos Legais → Brilho (escura por desenho) → carregamento → gameplay. Numa corrida, o jogo chegou ao quadro 5.663 com o mundo renderizando (missões, sombras em cascata, pedestres); noutra, travou numa tela de carregamento escura perto do quadro 2.048. <span class="ev m">Medido</span></p>
  <div class="note warn"><strong>Pacote de saves de origem não confiável.</strong> Um ZIP de 839 KB (16 arquivos: <code>Player~…/v13</code>, <code>SARC0000/v1</code>, <code>SARC0001/v2</code>, <code>SARC0015/v60</code>, <code>SettingsProfileSettings/v3</code>, LEIA-ME) é de terceiros. O <code>Player~v13</code> progredido carregaria direto no "Continuar" e pularia prólogo e Termos. Antes de usar: baixar numa pasta isolada, conferir que só há dados de save (nenhum <code>.exe</code> ou <code>.dll</code>), fazer backup da pasta de saves atual e copiar só os dados, com o aval do dono. Risco conhecido: o <code>SARC0015 v32</code> já fez o jogo travar no carregamento, e o v60 pode repetir isso.</div>
  <p class="muted">Para a via NVIDIA: o tracker da RTX usa <code>VICTORY_KEYS_FILE</code> com o mesmo princípio (teclas por arquivo, sem tocar no mouse). A sequência de Termos vale para as duas vias.</p>
  </div>

## 4.12 Cache de pipelines: por que grava 0 MB

<div class="col">
  <p>Sem cache, cada execução recompila ~2.400 pipelines e descarta 290–1.635 draws por quadro "sem pipeline" nos primeiros minutos. Em <code>pipeline/library.rs</code> o cache existe, mas o save é frágil: a biblioteca é um <b>arquivo mapeado</b>, não lido para um buffer. Ao salvar, o novo arquivo é renomeado por cima e, com o handle fechado, o Windows larga as páginas antigas, que passam a ler zeros. O driver recebe um pipeline de zeros e remove o dispositivo (<code>DXGI_ERROR_DRIVER_INTERNAL_ERROR</code>, corridas 72, 73 e 82). <span class="ev m">Medido</span></p>
  <p>Mitigações existentes: <code>GAMBIARRA_LIBRARY_HANDLE=0</code> (fecha o handle, comportamento antigo) e <code>GAMBIARRA_LIBRARY_MAP=0</code> (buffers em vez de mapa).</p>
  <div class="note"><strong>Confirmação pela documentação pública.</strong> A documentação de <code>ID3D12Device1::CreatePipelineLibrary</code> exige que o blob passado continue válido enquanto a biblioteca existir; o runtime não copia os dados. Um arquivo mapeado que é substituído quebra essa regra. Correção proposta: (1) ler o arquivo para um buffer próprio que vive tanto quanto a biblioteca, ou manter o handle aberto e nunca renomear por cima; (2) salvar <code>Serialize()</code> num arquivo temporário e só trocá-lo no próximo início, antes de criar a biblioteca; (3) guardar no cabeçalho do arquivo o driver, o adaptador e a versão do tradutor, e descartar o cache se algo mudar (o runtime também recusa um blob de outro driver com <code>D3D12_ERROR_DRIVER_VERSION_MISMATCH</code> ou <code>D3D12_ERROR_ADAPTER_NOT_FOUND</code>). Depois, rodar <code>gambiarra-cli warm</code> no primeiro boot. <span class="ev i">Inferido</span></div>
  </div>
