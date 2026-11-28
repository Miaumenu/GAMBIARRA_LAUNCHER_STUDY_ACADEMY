---
title: Compatibilidade
---

# Compatibilidade

## 4.1 Linha do tempo da compatibilidade

<div class="col">
</div>
<div class="wide">
  <div class="tbl"><table>
    <thead><tr><th>Etapa</th><th>Estado observado</th><th>O que mudou</th></tr></thead>
    <tbody>
      <tr><td>26–27/11</td><td><code>drawn=0</code>, <code>dispatched=0</code>; mais de 2.048 quadros só da arte de carregamento. Root signatures recusadas (<code>flags c00</code>); debug layer aceitava até <code>*_6_5</code>. Crash <code>0xc0000005</code> em <code>gambiarra-image+0xb5a5f8</code>, leitura em <code>0x68</code>.</td><td>Consulta centralizada de SM 6.6; criação de pipeline recusada com mensagem explícita; log de falhas de <code>CreateRootSignature</code>.</td></tr>
      <tr><td>Agility SDK</td><td>Shader Model 6.6 no Windows 10.</td><td><code>agility.rs</code> carrega o <code>D3D12Core.dll</code> 618.</td></tr>
      <tr><td>Correções 1–7</td><td>De INT3 no System Init até abertura em 3D.</td><td>Tabela 4: stubs trocados pelas DLLs reais.</td></tr>
      <tr><td>Emulação de mesh</td><td>Draws ~280 → ~5.000; GPU 24% → 80–96%.</td><td>Mesh shader como compute + vertex shader leitor (4.2).</td></tr>
      <tr><td>28/11 manhã, rev. 2</td><td>Abertura estável 270–300 s a 0,6–1 fps; cena escura.</td><td>Escada de cortes e contabilidade de memória: o custo é a camada.</td></tr>
      <tr><td>28/11 tarde <span class="new">NOVO</span></td><td>Com o pacote de saves completo, uma corrida chegou ao quadro 5.663 com o mundo renderizando (missões, sombras em cascata, pedestres); outra travou numa tela de carregamento escura perto do quadro 2.048.</td><td>Ferramentas novas (Tabela A1) commitadas em <code>origin/main</code>; mapa teclado→gamepad e causa da tela de Termos (4.11); causa do cache de 0 MB (4.12).</td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 3.</b> Linha do tempo. Cada documento de origem está certo para o build do seu dia. O registro original da RX 550, com notas e evidências, está em <code>reports/archive/legacy-contributor-workflow/contributors/amd/miaumenu/STATUS.md</code>; o antigo <code>estudos-tecnicos-gambiarra.html</code> foi arquivado em <code>reports/hardware/archive/</code>.</p>
  <div class="tbl"><table>
    <thead><tr><th>#</th><th>Sintoma</th><th>Causa</th><th>Correção</th><th>Estado</th></tr></thead>
    <tbody>
      <tr><td>1</td><td>INT3 em <code>+0x2237178</code> no System Init</td><td><code>G:</code> virtual apontava para pasta só com o exe; o título checa a raiz <code>"G:/"</code>.</td><td><code>game_dir</code> → pacote completo.</td><td class="y">Resolvido</td></tr>
      <tr><td>2</td><td>INT3 em <code>+0x56ABFA5</code></td><td>Stub do <code>XboxBvhBuilder</code> devolvia tamanho 0 → alocação nula → assert.</td><td>DLL real; estágios de GPU desligados (<code>GAMBIARRA_BVH_BUILDER=0</code>).</td><td class="y">Resolvido</td></tr>
      <tr><td>3</td><td>Tela inicial preta</td><td>Stub do Bink sempre "sem vídeo".</td><td><code>Bink2Scarlett.dll</code> real.</td><td class="y">Resolvido</td></tr>
      <tr><td>4</td><td>Divisão por zero em <code>+0x28F03E8</code></td><td>Stub <code>ffxQuery</code> não escrevia as fases do jitter; <code>quadro % 0</code>.</td><td>Loader FSR real; upscaler recusado; remendo de 8 fases.</td><td class="p">Ver 4.10</td></tr>
      <tr><td>5</td><td>Escrita proposital em <code>[0]</code> (vigia "GPU Loc Sig")</td><td>Quadros de 5–7 s; o título encerra o processo.</td><td>Emulação de mesh.</td><td class="y">Não se repetiu em 270 s</td></tr>
      <tr><td>6</td><td>Pipelines recusados (<code>E_INVALIDARG</code>)</td><td>Rasterização conservadora ausente.</td><td><code>Host::rasterizer</code> desliga o recurso.</td><td class="y">Resolvido (aproximado)</td></tr>
      <tr><td>7</td><td>Validador recusava o PSV</td><td>Nomes semânticos repetidos reaproveitados.</td><td><code>container::psv</code> grava um nome por elemento.</td><td class="y">Resolvido; corrigiu também o <code>rect.rs</code> antigo</td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 4.</b> Crashes e correções. A via NVIDIA chegou à mesma conclusão: DLLs reais de Bink e FidelityFX com uma camada fina na frente. Só <code>libHttpClient.GDK.dll</code> continua em stub, para manter o jogo offline.</p>
</div>
<div class="col">
  </div>

## 4.2 Emulação de mesh shaders via compute

<div class="col">
<pre>DispatchMesh(n) do título
  └─► mesh shader traduzido como COMPUTE (mesmo código, cs_6_6)
        cada lane grava seu vértice e sua primitiva num buffer da GPU
  └─► barreira UAV → leitura
  └─► DrawInstanced(n × maxPrim × 3) com o VERTEX SHADER LEITOR
        lê o canto k da primitiva p e entrega ao pixel shader original
 
DispatchMeshX indireto (contagem na memória da GPU)
  └─► passe conversor (HLSL cs_5_1): lê n, reserva espaço num anel,
        escreve dois comandos → ExecuteIndirect(compute) + ExecuteIndirect(draw)</pre>
  <p>Implementação: <code>shader/src/emit/lower.rs</code> (<code>with_mesh_as_compute</code>), <code>shader/src/emit/mesh_reader.rs</code>, <code>gpu/src/pipeline/host.rs</code> (<code>emulated_mesh</code>), <code>gpu/src/draw.rs</code>, <code>gpu/src/mesh.rs</code>. Controles: <code>GAMBIARRA_MESH_EMULATION</code>, <code>GAMBIARRA_MESH_SCRATCH_MB</code> (padrão 64). Três testes automatizados passam com validação pelo <code>dxil.dll</code>. Custo: 40–112 ms por quadro, ~10%; sem barreiras (<code>GAMBIARRA_MESH_RACY=1</code>, só diagnóstico) ganha 20–30% de GPU com muito ruído. <span class="ev m">Medido</span></p>
  <div class="note nv"><strong>Para a via NVIDIA.</strong> Abre o mesmo código para GPUs sem mesh shaders (GTX 10xx/16xx, Polaris, Vega, Intel antigas).</div>
  </div>
