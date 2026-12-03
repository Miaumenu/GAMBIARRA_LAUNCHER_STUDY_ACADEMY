import './blackScreen.css'

// Página "Tela preta". Os números vêm dos estudos do site e dos testes em testes/wave-probe/.
// A cena desenhada é uma ilustração própria, não uma captura do jogo.

const NIVEL = { m: 'Medido', i: 'Inferido', s: 'Suposição', t: 'Terceiros' }
const ev = (k) => `<span class="tp-ev tp-ev-${k}">${NIVEL[k]}</span>`
const doc = (href, texto) => `<a href="${href}" data-link="${href}">${texto}</a>`

const MODOS = {
  zero: {
    botao: 'Como está hoje',
    lux: '0,00000',
    texto: 'O programa de lux grava 0. Toda a luz do quadro seguinte é multiplicada por zero: o HUD aparece, o mundo não.',
    nivel: 'm',
  },
  baixo: {
    botao: 'Forçar 0,05',
    lux: '0,05000',
    texto: 'Com GAMBIARRA_FORCE_LUX=0.05 surge uma imagem intermediária, ainda em teste. É paliativo: um valor fixo erra outras cenas.',
    nivel: 'm',
  },
  um: {
    botao: 'Forçar 1,0',
    lux: '1,00000',
    texto: 'Sem compressão nenhuma, a faixa HDR passa de 1,0 e a tela estoura em branco.',
    nivel: 'm',
  },
  meta: {
    botao: 'O objetivo',
    lux: 'varia por quadro',
    texto: 'O próprio jogo calcula o fator a cada quadro. Ainda não conseguimos: esta imagem é só a ilustração da meta.',
    nivel: 's',
  },
}

const ONDAS = {
  ingenuo: {
    botao: 'Sem tradução',
    titulo: 'Resultado errado',
    texto: 'O código espera 32 lanes e recebe 64. As somas misturam os dois blocos.',
    alu: '2,30',
    onda: '1,06',
  },
  meia: {
    botao: 'Meia onda',
    titulo: 'Resultado correto, metade parada',
    texto: '32 lanes trabalham e 32 ficam mortas. Simples de fazer; custa quase o dobro em cálculo puro.',
    alu: '4,59',
    onda: '1,80',
  },
  pareado: {
    botao: 'Duas de 32',
    titulo: 'Resultado correto, onda cheia',
    texto: 'Dois blocos lógicos dividem a mesma onda e cada operação é separada por metade. No jogo, a junção de grupos já piorou 2 a 3 vezes.',
    alu: '2,33',
    onda: '1,94',
  },
}

const cidade = () => {
  const predios = [
    [0, 120, 70], [78, 80, 54], [140, 140, 62], [210, 62, 48], [266, 108, 80],
    [354, 44, 56], [418, 96, 66], [492, 70, 50], [550, 130, 90],
  ]
  return predios
    .map(([x, y, w], i) => {
      const janelas = []
      for (let jy = y + 14; jy < 236; jy += 18) {
        for (let jx = x + 10; jx < x + w - 10; jx += 16) {
          if ((jx * 7 + jy * 3 + i) % 5 < 2) janelas.push(`<rect x="${jx}" y="${jy}" width="6" height="8" fill="#ffd98a"/>`)
        }
      }
      return `<rect x="${x}" y="${y}" width="${w}" height="${250 - y}" fill="${i % 2 ? '#2b3a55' : '#1f2c44'}"/>${janelas.join('')}`
    })
    .join('')
}

const seletor = (grupo, itens, ativo) => `
  <div class="tp-seg" role="group">
    ${Object.entries(itens)
      .map(([k, v]) => `<button type="button" data-tp-${grupo}="${k}" aria-pressed="${k === ativo}">${v.botao}</button>`)
      .join('')}
  </div>`

export function renderBlackScreenView() {
  return `
  <div class="tp" data-lux="zero">
    <section class="tp-hero">
      <div class="tp-wrap tp-hero-grid">
        <div>
          <h1>Por que a tela fica preta</h1>
          <p class="tp-lead">O jogo roda, o som toca e o HUD aparece. A luz da cena é medida corretamente. No fim do caminho, um multiplicador vale zero.</p>
          <p class="tp-note">Mude o fator e veja o que acontece com a imagem.</p>
          ${seletor('lux', MODOS, 'zero')}
          <p class="tp-explica" aria-live="polite"><span data-tp-lux-texto>${MODOS.zero.texto}</span> <span data-tp-lux-ev>${ev('m')}</span></p>
        </div>

        <figure class="tp-tv">
          <svg viewBox="0 0 640 360" role="img" aria-label="Ilustração de uma cena cujo brilho depende do fator de lux">
            <rect width="640" height="360" fill="#000"/>
            <g class="tp-mundo">
              <rect width="640" height="360" fill="#16213a"/>
              <circle cx="520" cy="62" r="26" fill="#f4efd8"/>
              ${cidade()}
              <rect y="250" width="640" height="110" fill="#2a2f3a"/>
              <path d="M300 250 L190 360 M340 250 L450 360" stroke="#8b93a5" stroke-width="3" fill="none"/>
              <path d="M255 304 q10 -34 42 -34 h46 q32 0 42 34 v20 h-130 z" fill="#c43d3d"/>
              <circle cx="280" cy="326" r="13" fill="#0c0e12"/><circle cx="360" cy="326" r="13" fill="#0c0e12"/>
            </g>
            <rect class="tp-estouro" width="640" height="360" fill="#fff"/>
            <g class="tp-hud">
              <circle cx="56" cy="308" r="30" fill="none" stroke="#9bf00b" stroke-width="3"/>
              <path d="M56 292 l9 22 -9 -6 -9 6 z" fill="#9bf00b"/>
              <rect x="500" y="318" width="116" height="9" rx="4" fill="#333"/>
              <rect x="500" y="318" width="82" height="9" rx="4" fill="#9bf00b"/>
              <text x="616" y="306" text-anchor="end" fill="#fff" font-size="14">HUD</text>
            </g>
          </svg>
          <figcaption>Ilustração própria. Não é captura do jogo.</figcaption>
        </figure>
      </div>

      <div class="tp-wrap">
        <ol class="tp-fluxo" aria-label="Caminho da luz em um quadro">
          <li><span>Luminância da cena</span><b>~0,19</b></li>
          <li><span>Exposição</span><b>~1,6</b></li>
          <li><span>Entrada do lux</span><b>0,068 a 1,0</b></li>
          <li class="tp-lux"><span>Fator de lux</span><b data-tp-lux-valor>0,00000</b></li>
          <li class="tp-saida"><span>Luz do próximo quadro</span><b data-tp-saida>apagada</b></li>
        </ol>
        <p class="tp-note">Valores da cena preta na RX 550. ${doc('/estudos/cena-preta', 'Ver o diagnóstico completo')}</p>
      </div>
    </section>

    <nav class="tp-indice" aria-label="Nesta página">
      <div class="tp-wrap">
        <a href="#teoria">A teoria</a><a href="#xbox">Xbox e PC</a><a href="#tiers">Tiers da placa</a><a href="#ondas">Ondas</a><a href="#funcionou">O que funcionou</a><a href="#caminho">Para onde ir</a>
      </div>
    </nav>

    <section id="teoria" class="tp-wrap tp-sec">
      <h2>A teoria</h2>
      <p class="tp-lead">No fim de cada quadro, o programa <code>ComputeLuxCompressionInfo</code> lê a faixa de brilho da cena e grava um fator. Todos os programas de iluminação do quadro seguinte multiplicam a luz por ele.</p>
      <div class="tp-duas">
        <div class="tp-quadro">
          <h3>O que está provado</h3>
          <p>A entrada chega sã e a saída é 0. Forçar a saída leva a cena de preto a branco. ${ev('m')}</p>
        </div>
        <div class="tp-quadro tp-aberto">
          <h3>O que ainda não está</h3>
          <p>A causa do zero. A suspeita é que a entrada esteja ligada como buffer cru onde o programa espera uma textura, como relata outro fork. ${ev('t')} ${ev('i')}</p>
        </div>
      </div>
      <p>Esta é a cena preta dentro do jogo. Há outras telas pretas com outras causas: ${doc('/problemas/tela-preta', 'veja a tabela por sintoma')}. No projeto Native o bloqueio atual é outro, a remoção do dispositivo <code>0x887A0005</code>: ${doc('/nativo/estado', 'ver estado')}.</p>
    </section>

    <section id="xbox" class="tp-wrap tp-sec">
      <h2>Feito para o Xbox, rodando no PC</h2>
      <p class="tp-lead">O título foi escrito para o hardware e para a API gráfica do console. Cada diferença abaixo precisa de tradução.</p>
      <table class="tp-tabela">
        <thead><tr><th>Parte</th><th>No Xbox Series</th><th>Na nossa RX 550</th></tr></thead>
        <tbody>
          <tr><th>GPU</th><td>RDNA 2</td><td>GCN 4 (Polaris)</td></tr>
          <tr><th>API</th><td>D3D12.X</td><td>D3D12 do Windows, por uma camada que traduz os comandos</td></tr>
          <tr><th>Memória</th><td>Unificada entre CPU e GPU</td><td>2 GB de vídeo separados, com cópias pelo PCIe</td></tr>
          <tr><th>Ondas</th><td>32 e 64 lanes</td><td>Só 64 lanes</td></tr>
          <tr><th>Geometria</th><td>Mesh shaders</td><td>Sem mesh shaders: emulação por compute</td></tr>
        </tbody>
      </table>
    </section>

    <section id="tiers" class="tp-wrap tp-sec">
      <h2>Os tiers que a nossa placa tem</h2>
      <p class="tp-lead">Três recursos da RX 550 que podem ajudar na tradução. Só o primeiro foi testado lendo dados.</p>

      <div class="tp-tier">
        <div class="tp-tier-nome"><b>3</b><span>Resource Binding</span></div>
        <div>
          <p>O jogo pede 1.245.184 vistas. A suspeita era que as que passam de 1.000.000 lessem vazio, o que dá textura preta. Em 03/12/2026 a placa leu corretamente nas posições 999.999, 1.000.000, 1.100.000 e 1.245.183. ${ev('m')}</p>
          <div class="tp-heap" role="img" aria-label="Heap de 1.245.184 vistas, lido corretamente além de 1.000.000">
            <i class="tp-heap-ate"></i><i class="tp-heap-alem"></i>
            <em style="left:0%"></em><em style="left:80.3%"></em><em style="left:88.3%"></em><em style="left:99.6%"></em>
          </div>
          <div class="tp-heap-legenda"><span>0</span><span style="left:80.3%">1.000.000</span><span>1.245.183</span></div>
          <p class="tp-note">Testado só com vistas de buffer. Se o jogo ainda lê vazio, vale procurar o limite na camada de tradução. ${ev('i')}</p>
        </div>
      </div>

      <div class="tp-tier">
        <div class="tp-tier-nome"><b>2</b><span>Resource Heap</span></div>
        <div><p>Permite buffers, texturas e alvos de desenho no mesmo heap de memória. Pode aproximar a reutilização de memória que o console faz. ${ev('s')}</p></div>
      </div>

      <div class="tp-tier">
        <div class="tp-tier-nome"><b>2</b><span>Tiled Resources</span></div>
        <div><p>Permite mapear memória por blocos, útil com só 2 GB. Atenção: neste tier, ler um bloco sem memória devolve zero, que na imagem também vira preto. ${ev('s')}</p></div>
      </div>
    </section>

    <section id="ondas" class="tp-wrap tp-sec">
      <h2>Código de 32 numa onda de 64</h2>
      <p class="tp-lead">Medido com um shader nosso, não com o jogo. Ondas não são a causa comprovada da tela preta.</p>
      ${seletor('onda', ONDAS, 'pareado')}
      <div class="tp-ondas">
        <div class="tp-lanes" data-modo="pareado" aria-hidden="true">
          ${Array.from({ length: 64 }, (_, i) => `<i class="${i < 32 ? 'a' : 'b'}" style="--d:${(i % 16) * 55}ms">${i}</i>`).join('')}
        </div>
        <div aria-live="polite">
          <h3 data-tp-onda-titulo>${ONDAS.pareado.titulo}</h3>
          <p data-tp-onda-texto>${ONDAS.pareado.texto}</p>
          <dl class="tp-tempos">
            <div><dt>Cálculo puro</dt><dd><span data-tp-alu>${ONDAS.pareado.alu}</span> ms</dd></div>
            <div><dt>Operações de onda</dt><dd><span data-tp-onda-ms>${ONDAS.pareado.onda}</span> ms</dd></div>
          </dl>
          <p>${doc('/estudos/wave-e-tiers', 'Ver o teste e o que ele não cobre')}</p>
        </div>
      </div>
    </section>

    <section id="funcionou" class="tp-wrap tp-sec">
      <h2>O que realmente funcionou</h2>
      <div class="tp-duas">
        <div class="tp-lista tp-sim">
          <h3>Funcionou</h3>
          <ul>
            <li>${doc('/funciona/r-001-agility-sdk', 'Agility SDK')}: sem Shader Model 6.6, nada era desenhado.</li>
            <li>${doc('/funciona/r-002-dlls-reais', 'DLLs reais')}: vídeos de abertura.</li>
            <li>${doc('/funciona/r-003-emulacao-mesh', 'Emulação de mesh')}: o mundo 3D em placa sem mesh shaders.</li>
            <li>${doc('/funciona/r-006-light-probe', 'Light probe')}: achou o fator zero. É ferramenta, não cura.</li>
          </ul>
        </div>
        <div class="tp-lista tp-nao">
          <h3>Não funcionou</h3>
          <ul>
            <li>Limitar a exposição (<code>CLAMP_EXPOSURE</code>): a cena continuou preta.</li>
            <li>Desligar a luz ambiente (<code>AMBIENT=0</code>): não mudou.</li>
            <li>Usar <code>FORCE_LUX</code> como correção: um valor fixo erra as outras cenas.</li>
            <li>Juntar grupos wave32 no jogo: ficou 2 a 3 vezes pior.</li>
          </ul>
        </div>
      </div>
    </section>

    <section id="caminho" class="tp-wrap tp-sec">
      <h2>Para onde ir</h2>
      <p class="tp-lead">Em ordem. Cada passo diz como saber se deu certo.</p>
      <ol class="tp-passos">
        <li><h3>Ver o que está ligado na entrada do lux</h3><p>Registrar tipo e formato da vista no momento do dispatch. Certo se soubermos se é buffer cru ou textura.</p></li>
        <li><h3>Ligar como textura</h3><p>Certo se <code>lux</code> ficar maior que 0 e variar por quadro, sem <code>FORCE_LUX</code>.</p></li>
        <li><h3>Contar leituras de slot nulo por passe</h3><p>São 261 avisos no log. Cruzar com os passes que saem pretos e conferir o limite de vistas na camada.</p></li>
        <li><h3>Recuperar os draws descartados</h3><p>Cerca de 400 por quadro usam <code>SV_Barycentrics</code>. Certo se o contador cair e os objetos aparecerem.</p></li>
        <li><h3>Depois, as ondas</h3><p>Aplicar meia onda ou pareado só no programa recusado e comparar a imagem.</p></li>
      </ol>
    </section>

    <p class="tp-wrap tp-rodape">Projeto independente de estudo, sem vínculo com a Microsoft ou com a marca Xbox.</p>
  </div>`
}

export function mountBlackScreenView(root) {
  const page = root.querySelector('.tp')
  if (!page) return null
  const set = (sel, v) => { page.querySelector(sel).textContent = v }
  const marcar = (attr, valor) =>
    page.querySelectorAll(`[${attr}]`).forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute(attr) === valor)))

  const onClick = (e) => {
    const lux = e.target.closest('[data-tp-lux]')
    if (lux) {
      const k = lux.getAttribute('data-tp-lux')
      page.dataset.lux = k
      marcar('data-tp-lux', k)
      set('[data-tp-lux-texto]', MODOS[k].texto)
      page.querySelector('[data-tp-lux-ev]').innerHTML = ev(MODOS[k].nivel)
      set('[data-tp-lux-valor]', MODOS[k].lux)
      set('[data-tp-saida]', { zero: 'apagada', baixo: 'parcial', um: 'estourada', meta: 'correta' }[k])
    }
    const onda = e.target.closest('[data-tp-onda]')
    if (onda) {
      const k = onda.getAttribute('data-tp-onda')
      marcar('data-tp-onda', k)
      page.querySelector('.tp-lanes').dataset.modo = k
      set('[data-tp-onda-titulo]', ONDAS[k].titulo)
      set('[data-tp-onda-texto]', ONDAS[k].texto)
      set('[data-tp-alu]', ONDAS[k].alu)
      set('[data-tp-onda-ms]', ONDAS[k].onda)
    }
  }
  page.addEventListener('click', onClick)

  // as barras do heap enchem quando a seção aparece na tela
  const heap = page.querySelector('.tp-heap')
  const obs = new IntersectionObserver(([x]) => x.isIntersecting && heap.classList.add('visto'), { threshold: 0.6 })
  obs.observe(heap)

  return {
    destroy() {
      page.removeEventListener('click', onClick)
      obs.disconnect()
    },
  }
}
