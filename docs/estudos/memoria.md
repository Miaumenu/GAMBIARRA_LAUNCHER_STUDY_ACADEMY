---
title: Memória
---

# Memória

## 4.5 Onde está a memória

<div class="col">
</div>
<div class="wide">
  <div class="stats">
    <div class="stat"><div class="k">VRAM em uso / orçamento</div><div class="v">2.754 / 1.564 MB</div><div class="d">176% do orçamento</div></div>
    <div class="stat"><div class="k">RAM usada pela GPU</div><div class="v">7,4 GB</div><div class="d">lida pelo PCIe</div></div>
    <div class="stat"><div class="k">RAM privada do processo</div><div class="v">15,9 GB</div><div class="d">PC com 456 MB livres</div></div>
    <div class="stat"><div class="k">Biblioteca de pipelines</div><div class="v">0 MB</div><div class="d">causa em 4.12</div></div>
  </div>
  <figure>
    <div class="fig">
    <svg viewBox="0 0 680 170" role="img" aria-labelledby="f3t">
      <title id="f3t">Composição da VRAM em uso comparada ao orçamento</title>
      <rect class="s1" x="40" y="40" width="203.6" height="36"/><rect class="s2" x="243.6" y="40" width="115.2" height="36"/><rect class="s3" x="358.8" y="40" width="49" height="36"/><rect class="s4" x="407.8" y="40" width="55.6" height="36"/><rect class="s5" x="463.4" y="40" width="127.4" height="36"/>
      <line class="budget" x1="352.8" y1="28" x2="352.8" y2="88"/>
      <text x="352.8" y="22" font-size="12" text-anchor="middle">orçamento 1.564 MB</text>
      <text x="598" y="63" font-size="12" font-weight="600">2.754 MB</text>
      <line class="axis" x1="40" y1="92" x2="600" y2="92"/>
      <text x="40" y="108" font-size="11" text-anchor="middle" class="t-muted">0</text><text x="180" y="108" font-size="11" text-anchor="middle" class="t-muted">700</text><text x="320" y="108" font-size="11" text-anchor="middle" class="t-muted">1.400</text><text x="460" y="108" font-size="11" text-anchor="middle" class="t-muted">2.100</text><text x="600" y="108" font-size="11" text-anchor="middle" class="t-muted">2.800 MB</text>
      <rect class="s1" x="40" y="126" width="12" height="12"/><text x="58" y="137" font-size="12">alvos de render 1.018</text>
      <rect class="s2" x="200" y="126" width="12" height="12"/><text x="218" y="137" font-size="12">pool de texturas 576</text>
      <rect class="s3" x="360" y="126" width="12" height="12"/><text x="378" y="137" font-size="12">texturas 245</text>
      <rect class="s4" x="470" y="126" width="12" height="12"/><text x="488" y="137" font-size="12">buffers vivos 278</text>
      <rect class="s5" x="40" y="150" width="12" height="12"/><text x="58" y="161" font-size="12">restante não detalhado no log 637 (diferença calculada)</text>
    </svg>
    </div>
    <figcaption class="caption"><b>Figura 3.</b> VRAM em uso no degrau 2 (640×360). Alvos de render têm tamanho fixo e não acompanham a resolução; texturas do jogo são só 245 MB. <span class="ev m">Medido</span> · bloco cinza <span class="ev i">Inferido</span></figcaption>
  </figure>
  <div class="tbl"><table>
    <thead><tr><th>Fora da placa</th><th>Tamanho</th><th>Observação</th></tr></thead>
    <tbody>
      <tr><td>Janelas espelhando a memória do jogo</td><td>2.476 MB (605 janelas)</td><td>Upload heaps write-combined lidos pela GPU pelo barramento. Só 1.450 MB ficam entre o primeiro e o último endereço pedido: ~1 GB parece sobra da grade de 4 MiB.</td></tr>
      <tr><td>Blocos de upload write-combined</td><td>~6 GB</td><td>132 × 32 MB, 11 × 64 MB, 3 × 128 MB, 1 × 256 MB.</td></tr>
      <tr><td>Listas de comando</td><td>671 vivas, 103 MB</td><td>241 nunca foram resetadas.</td></tr>
      <tr><td>Alocações pequenas da camada</td><td>1.340 MB / 1,26 mi blocos</td><td>217 MB em blocos &lt; 4 KiB.</td></tr>
      <tr><td>Shaders e traduções</td><td>189 + 79 MB</td><td>19.098 containers, 2.431 traduções.</td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 7.</b> Memória fora da VRAM. Por quadro, a CPU gasta 61–173 ms copiando 45–156 MB para a placa, 78 ms procurando o que os shaders escreveram e 33 ms devolvendo (<code>EXACT_BACK</code>). Os ~159 ms entre o present e a primeira chamada de lista são o código do jogo rodando nativo.</p>
</div>
<div class="col">
  </div>

## 4.6 Classificação da memória pela intenção do jogo (memclass)

<div class="col">
  <p>O HLE (<code>modules/xmem.rs</code>, <code>note_protection</code>) registra os bits de proteção de <code>XMemVirtualAlloc</code>: <code>0x200</code> = CPU sem cache, <code>0x400</code> = CPU em write-combined, <code>0x800</code> e acima = bits da GPU. A instrumentação <code>gpu/src/memclass.rs</code> cruzou esses bits com a contabilidade.</p>
</div>
<div class="wide">
  <div class="tbl"><table>
    <thead><tr><th>Proteção</th><th>MB</th><th>Leitura</th><th>Evidência</th></tr></thead>
    <tbody>
      <tr><td><code>0x22004</code></td><td class="n">1.614</td><td>GPU + cacheável, com bit <code>0x20000</code> de significado não confirmado</td><td><span class="ev m">Medido</span> · <span class="ev s">Suposição</span></td></tr>
      <tr><td><code>0x2404</code></td><td class="n">1.277</td><td>Write-combined: a CPU escreve e nunca lê de volta</td><td><span class="ev m">Medido</span> · <span class="ev i">Inferido</span></td></tr>
      <tr><td><code>0x1</code> + <code>0x4</code></td><td class="n">218</td><td>Só CPU</td><td><span class="ev m">Medido</span></td></tr>
      <tr><td>Janelas espelhadas (endereço real)</td><td class="n">~1.555 + 353</td><td><i>unknown</i>: vêm de memória mapeada por seção (<code>CreateFileMappingW</code> + <code>MapViewOfFile3</code>, <code>PAGE_READWRITE</code>, <code>xmem.rs</code> ~670)</td><td><span class="ev m">Medido</span></td></tr>
    </tbody>
  </table></div>
  <p class="caption"><b>Tabela 8.</b> Fase 1. O 1,28 GB write-combined e a memória que custa barramento são conjuntos diferentes.</p>
</div>
<div class="col">
  <div class="note key"><strong>Fase 1b (<code>window_cover_by_written</code>).</strong> Das janelas, <b>1.910–1.918 MB são entrada só-leitura da GPU</b> e <b>0 MB são escritos pela GPU</b>. A cópia de volta (43 ms em 294 pedaços + 19 ms) roda sobre as cópias de buffer na placa (~12 MB/quadro, 353 MB vivos). ~1,9 GB não precisariam de espelho nem de cópia de volta. <span class="ev m">Medido</span></div>
  <div class="note"><strong>Achado da pesquisa <span class="new">NOVO</span>.</strong> Como as janelas vêm de uma <i>seção</i> de memória, existe uma API pública que serve exatamente a esse caso: <code>ID3D12Device3::OpenExistingHeapFromFileMapping(HANDLE hFileMapping, …)</code> abre uma seção existente como <code>ID3D12Heap</code>; há também <code>OpenExistingHeapFromAddress</code> e, no <code>ID3D12Device13</code>, <code>OpenExistingHeapFromAddress1(pAddress, size, …)</code> para uma faixa (todas no <code>d3d12.idl</code> de <code>microsoft/DirectX-Headers</code>). A GPU passaria a ler a memória do próprio jogo pelo barramento, sem upload heap duplicado e sem a cópia por quadro das janelas só-leitura. Não precisa de ReBAR nem de VRAM livre, então serve também na RX 550. Ressalvas: é memória de sistema com cache da CPU (leituras da GPU coerentes pelo PCIe, possivelmente mais lentas que write-combined), só aceita buffers, e o comportamento com o write-watch precisa ser testado. Ver H14 e 12.2. <span class="ev s">Suposição</span></div>
  </div>

## 4.7 Fase 3 bloqueada pelo hardware

<div class="col">
  <p><code>GAMBIARRA_WINDOWS_BAR_MB</code> coloca as janelas num heap <code>D3D12_HEAP_TYPE_GPU_UPLOAD</code>. Com <code>=1800</code>, a memória compartilhada não caiu (8,5 GB) e o log disse <code>card memory the CPU maps supported=false</code>: a RX 550 não tem Resizable BAR (o recurso aparece no D3D12 como <code>GPUUploadHeapSupported</code>). O caminho alternativo (<code>GAMBIARRA_CARD_WINDOWS_MB</code>, heap default com o lado da CPU na RAM) e a proposta <code>GAMBIARRA_WC_ON_CARD_MB</code> (cópia principal das janelas write-combined na placa, alimentada pelo write-watch; hoje a placa guarda só 7 cópias, 278 MB) dependem de espaço numa VRAM a 176%. <span class="ev m">Medido</span></p>
  <div class="note nv"><strong>Para a via NVIDIA.</strong> Numa RTX com ReBAR, a Fase 3 cabe; com 8 GB e ~6,1 GB em uso, o espaço é curto. Testar primeiro o heap sobre a seção (H14), que não gasta VRAM. <span class="ev s">Suposição</span></div>
  </div>
