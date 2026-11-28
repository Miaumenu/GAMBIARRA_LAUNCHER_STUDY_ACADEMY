---
title: Métodos e procedência
---

# Métodos e procedência

## 2.1 Máquina de referência (via AMD)

<div class="col">
</div>
<div class="wide">
  <div class="tbl"><table>
    <thead><tr><th>Item</th><th>Valor</th><th>Observação</th></tr></thead>
    <tbody>
      <tr><td>GPU</td><td>Radeon RX 550, 2 GB (Polaris / GCN 4)</td><td>Sem mesh shaders, só ondas de 64 lanes, sem rasterização conservadora, sem <code>SV_Barycentrics</code>, sem Resizable BAR.</td></tr>
      <tr><td>Barramento</td><td>PCIe 3.0 ×8</td><td>~8 GB/s contra 112 GB/s da própria VRAM.</td></tr>
      <tr><td>Driver</td><td>AMD 31.0.12029.10015 (29/11/2022)</td><td>Defasado. A AMD lista o Adrenalin 26.11.2 WHQL (25/11/2026) para a RX 550.</td></tr>
      <tr><td>Runtime D3D12</td><td>Agility SDK 618</td><td>Habilita Shader Model 6.6 no Windows 10. Sem a camada de depuração (<code>d3d12SDKLayers.dll</code>).</td></tr>
      <tr><td>CPU / RAM</td><td>Ryzen 7 3700X / ~24 GB</td><td>O processo chega a 15,9 GB de RAM privada no mundo.</td></tr>
      <tr><td>Sistema</td><td>Windows 10 19045</td><td>—</td></tr>
      <tr><td>Título</td><td>Versão 1.0.2.1 (Series), modo Series S</td><td>Preset <code>amd-gcn-no-mesh</code>.</td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 1.</b> Máquina AMD. A máquina NVIDIA está na Tabela 18.</p>
</div>
<div class="col">
  </div>

## 2.2 Protocolo de medição

<div class="col">
  <ul>
    <li>Build <code>diag</code>: <code>cargo build --locked --profile diag -p gambiarra-cli --features diagnostics</code>.</li>
    <li>Entrada fixa por pad virtual (<code>GAMBIARRA_KEYS</code>), 300 s por corrida. A sequência antiga parava na segunda caixa da tela de Termos; a corrigida está em 4.11.</li>
    <li>Tempo por comando: <code>GAMBIARRA_GPU_TIMING=1</code> com <code>GAMBIARRA_D3D12_DRED=1</code>. O timing perturba o ritmo, então números de fps vêm de corridas sem ele.</li>
    <li>Memória: linhas <code>copystat: memory*</code>, <code>memory by class</code> e contadores do Windows.</li>
    <li>Base e teste no mesmo binário; uma variável por corrida; reversão se piorar o p95 ou a imagem.</li>
    <li>Caches e saídas fora do checkout (<code>%LOCALAPPDATA%\GambiarraLauncher\</code>), conforme a política de assets. Definir <code>GAMBIARRA_CACHE_DIR</code> para uma pasta fora do checkout antes de executar; não guardar executáveis, dumps ou arquivos derivados do jogo no repositório.</li>
    <li>Corridas de 26–27/11 guardadas em <code>%LOCALAPPDATA%\GambiarraLauncher\shader-studies\</code>: <code>baseline</code> (logs informativos), <code>root-signature-diagnostic</code> (debug layer e DRED), <code>root-signature-no-index</code> (sem as flags de indexação direta), <code>warp-baseline</code> (adaptador de software WARP, que também não deu caminho válido para medir), <code>compatibility-guard</code> (checagem antecipada de SM 6.6) e <code>first-attempt-blocked</code> (bloqueada pela política de cache, logs preservados).</li>
    <li>Otimizador de shaders: máscara padrão <code>63</code>; <code>GAMBIARRA_SHADER_OPT=0</code> desliga as otimizações e não deve ser presumido como correção de fps. Uma variável por execução, com cópia dos logs.</li>
    <li>Comandos de referência (PowerShell):<pre>cargo build --locked --profile diag -p gambiarra-cli --features diagnostics
.\target\diag\gambiarra-cli.exe preset show
$env:GAMBIARRA_KEYS = '40:Enter'
$env:GAMBIARRA_LOG = 'info'
$env:GAMBIARRA_D3D12_DEBUG = '1'
.\target\diag\gambiarra-cli.exe run 'C:\caminho\para\game_scarlett_master.exe' --console series-s --execute</pre></li>
    <li>Como cada corrida ao vivo custa minutos a ~1 fps e é instável (às vezes trava numa tela escura perto do quadro 2.048), preferir diagnóstico por código e instrumentação a corridas cegas.</li>
  </ul>
  </div>

## 2.3 Método da via NVIDIA

<div class="col">
  <p>Leitura de metadados, notas de release e código pela API pública do GitHub, sem executar binários de terceiros; números de desempenho deles são <span class="ev t">Terceiros</span>. Os testes na RTX 3060 Ti (seção 11) usam o motor AconteseNvidia 0.2.4 e são <span class="ev m">Medido</span>.</p>
  </div>

## 2.4 Contribuição de terceiros

<div class="col">
  <p>Relatórios de outras máquinas entram por PR ou pelo formulário de issue de hardware, preenchendo <code>_TEMPLATE.md</code> com versão/commit, driver, Windows, capacidades consultadas e resultado, com trechos de log sanitizados. A equipe atualiza <code>docs/hardware-compatibility.md</code> depois de revisar.</p>
  </div>

## 2.5 Procedência das fontes

<div class="col">
  <p>Os headers do GXDK (por exemplo <code>d3d12_x.h</code>) trazem <i>Copyright (C) Microsoft Corporation. All Rights Reserved.</i> e são material de console distribuído sob contrato. Regra adotada: <b>nenhum material de console sob contrato entra no projeto</b>; todo código vem da fonte pública original, conferida pela URL. A pesquisa desta revisão (seção 12) conferiu cada item num clone dos repositórios públicos.</p>
  </div>

## 2.6 Pesquisa em fontes públicas

<div class="col">
  <p>Foram clonados sem checkout (só a árvore e os arquivos consultados) os repositórios <code>microsoft/Xbox-GDK-Samples</code> (commit de 06/11/2026), <code>GPUOpen-LibrariesAndSDKs/FidelityFX-SDK</code> (AMD FSR SDK 2.4.0, 28/10/2026), <code>microsoft/DirectX-Headers</code> (09/11/2026), <code>microsoft/DirectXTK12</code>, <code>microsoft/DirectStorage</code> e <code>microsoft/PixEvents</code>. Licenças foram lidas do arquivo LICENSE de cada um. Nada foi compilado ou executado.</p>
</div>
<div class="col">
  </div>
