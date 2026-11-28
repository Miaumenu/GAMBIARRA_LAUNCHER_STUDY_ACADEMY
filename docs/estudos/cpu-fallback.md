---
title: CPU, iluminação e exportação
---

# CPU, iluminação e exportação

## 4.13 Camada de CPU, iluminação de fallback e exportação do mapa

### CPU: o código do jogo roda nativo

<div class="col">
<pre>Executável x86-64 do título
  ├─ instruções comuns ───────────────► CPU do PC (nativo, sem tradução)
  ├─ instruções do Zen 2 ausentes ────► handler de exceção + emulação pontual
  └─ imports Xbox/GDK/D3D12.X ────────► gambiarra-hle ─► APIs do Windows / D3D12
                                                     └─► gambiarra-gpu + tradutor de shaders</pre>
  <ul>
    <li><b>Carregador</b> (<code>gambiarra-loader</code>): mapeia executável e DLLs, TLS e threads, resolve imports na ordem HLE → host permitido → DLL do título → stub que nomeia a função ausente.</li>
    <li><b>Emulação pontual</b> (<code>console_insn.rs</code>): <code>CLWB</code> sem efeito; <code>CLZERO</code> zera blocos (o laço reconhecido vira stores comuns depois da primeira exceção); <code>MONITORX/MWAITX</code> viram espera curta; <code>RDPRU</code> devolve um contador do <code>QueryPerformanceCounter</code> (aproximação que pode afetar timeouts); <code>RDPID</code>, <code>EXTRQ</code> e <code>INSERTQ</code> tratadas no contexto da exceção.</li>
    <li><b>Ryzen × Intel.</b> Processadores AMD Zen, inclusive os X3D, executam a maior parte dessas instruções direto; Intel não tem várias delas e cada uma vira exceção (H9; ~2,1 milhões numa sessão de 40 min na RTX).</li>
    <li><b>Para o fps:</b> o custo de CPU medido não vem de emular instruções, e sim da camada gráfica. <code>cargo test -p gambiarra-loader</code> passou (42 testes).</li>
  </ul>
  </div>

### Iluminação sem ray tracing (`ambient.rs`)

<div class="col">
  <p>O ray tracing do título é travessia de BVH própria em compute, não DXR. Com o construtor desligado, <code>GAMBIARRA_AMBIENT=1</code> reconhece pelos nomes os passes de radiância, sondas e volume de ar, estima uma luz indireta a partir da radiância na tela e, no passe <i>raise</i>, reconstrói posição e normal da profundidade e amostra 12 pontos em espiral para escurecer cantos (parecido com SSAO). Não faz sombras de sol e lâmpadas, oclusão fora da tela nem reflexos. Controles: <code>AMBIENT_SHADE</code>, <code>AMBIENT_TINT=r,g,b</code>, <code>AMBIENT_FILE</code> (do Belobug). Os testes <code>ambient::tests</code> passam; o efeito não foi validado numa imagem do mundo.</p>
  </div>

### Exportar o mapa para a Unreal Engine: ainda não dá

<div class="col">
  <p>Não há extrator de mundo nem exportador FBX/glTF. A inspeção estática do executável (PE x64 de 120 MB, 587 funções importadas de 68 DLLs) mostra dependências gráficas (<code>xmem.dll</code>, <code>d3d12_xs.dll</code>, <code>XboxBvhBuilder.dll</code>), não o mapa. <code>gambiarra-formats</code> lê texturas, BCPack e XMA, não malhas nem cenários; mesh shaders são programas que desenham, não dados de vértices. Faltariam cinco etapas (localizar o pacote do mundo, decodificar a cena, converter texturas e materiais, exportar, montar o nível), e <code>docs/asset-policy.md</code> proíbe guardar no repositório dados derivados do jogo.</p>
  </div>
