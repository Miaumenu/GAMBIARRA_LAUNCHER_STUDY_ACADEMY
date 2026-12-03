import studyData from 'virtual:study-data'
import { filterAndSortGpus } from '../lib/studyLogic.js'
import {
  escapeAttr,
  escapeHtml,
  fmtNum,
  icon,
  PLATFORM_ACCENT,
  renderConfidence,
} from '../lib/ui.js'

const { dados, nativo, constantes } = studyData
const { NOME_PLATAFORMA } = constantes

export function renderHomeMeasurements(state = { vendor: 'all', sort: 'fps' }) {
  const META = dados.meta_fps
  const filteredGpus = filterAndSortGpus(dados.placas, {
    vendor: state.vendor,
    sort: state.sort,
  })
  const vendorCounts = {
    all: dados.placas.length,
    nvidia: dados.placas.filter((p) => p.plataforma === 'nvidia').length,
    amd: dados.placas.filter((p) => p.plataforma === 'amd').length,
  }
  const ultima = dados.relatorios.map((r) => r.data).sort().pop()

  return `
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
        <div>
          <div class="inline-flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400">
            ${icon('gauge', 'w-4 h-4')}
            <span>Telemetria por hardware</span>
          </div>
          <h2 class="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Medições e resultados
          </h2>
          <p class="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Quadros reais por segundo rumo aos ${META} fps (sem frame generation). Clique em uma placa para ver problemas conhecidos, soluções e referências cruzadas.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <div class="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            ${[
              { id: 'all', label: `Todas (${vendorCounts.all})` },
              { id: 'nvidia', label: `NVIDIA (${vendorCounts.nvidia})` },
              { id: 'amd', label: `AMD (${vendorCounts.amd})` },
            ]
              .map(
                (btn) => `
                <button
                  type="button"
                  data-vendor-filter="${btn.id}"
                  class="px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    state.vendor === btn.id
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }"
                >${btn.label}</button>
              `
              )
              .join('')}
          </div>

          <select
            data-gpu-sort
            aria-label="Ordenar placas"
            class="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] text-slate-800 dark:text-slate-200 cursor-pointer"
          >
            <option value="fps" ${state.sort === 'fps' ? 'selected' : ''}>Maior FPS real</option>
            <option value="reports" ${state.sort === 'reports' ? 'selected' : ''}>Mais relatórios</option>
            <option value="name" ${state.sort === 'name' ? 'selected' : ''}>Nome da placa</option>
          </select>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 anim-stagger">
        ${filteredGpus
          .map((p) => {
            const acc = PLATFORM_ACCENT[p.plataforma] || PLATFORM_ACCENT.mac
            const fps = p.melhor?.fps_real
            const pct = Math.min(100, ((fps || 0) / META) * 100)
            const motorLabel = p.melhor
              ? p.melhor.motor === 'GambiarraLauncher'
                ? 'Gambiarra'
                : 'Referência'
              : '—'
            const fgLabel =
              p.melhor?.fps_exibido && p.melhor.fps_exibido !== p.melhor.fps_real
                ? `${fmtNum(p.melhor.fps_exibido)} fps`
                : '—'

            return `
              <a href="/placas/${escapeAttr(p.slug)}" data-link="/placas/${escapeAttr(p.slug)}" class="group flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] p-5 hover:border-blue-600 dark:hover:border-blue-400 hover:-translate-y-0.5 transition-all duration-200">
                <div>
                  <div class="flex items-center justify-between gap-2 text-xs">
                    <span class="font-semibold ${acc.text}">${escapeHtml(NOME_PLATAFORMA[p.plataforma] || p.plataforma)}${p.ficha ? ` · ${escapeHtml(p.ficha.arquitetura)}` : ''}</span>
                    ${p.ficha ? `<span class="font-mono-tabular text-slate-500 dark:text-slate-400">${escapeHtml(p.ficha.faixa)}</span>` : ''}
                  </div>
                  <h3 class="mt-2 font-display text-base font-bold text-slate-900 dark:text-slate-50 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">${escapeHtml(p.nome)}</h3>
                  <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    ${p.ficha ? `${escapeHtml(p.ficha.vram)} · ${p.ficha.mesh ? 'com' : 'sem'} mesh shaders` : 'Sem ficha técnica'}
                  </p>

                  <div class="mt-4 flex items-baseline gap-1.5">
                    <span class="font-mono-tabular text-3xl font-extrabold tracking-tight ${fps != null ? 'text-slate-900 dark:text-slate-50' : 'text-slate-400 dark:text-slate-600'}">${fmtNum(fps)}</span>
                    <span class="text-xs text-slate-500 dark:text-slate-400">/ ${META} fps reais</span>
                  </div>

                  <div class="mt-2.5 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div class="h-full rounded-full bg-blue-600 dark:bg-blue-400" style="width:${pct}%"></div>
                  </div>
                </div>

                <div class="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                  <dl class="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <dt class="text-slate-500 dark:text-slate-400">Frame gen</dt>
                      <dd class="mt-0.5 font-semibold font-mono-tabular text-slate-900 dark:text-slate-100">${fgLabel}</dd>
                    </div>
                    <div>
                      <dt class="text-slate-500 dark:text-slate-400">Pessoas</dt>
                      <dd class="mt-0.5 font-semibold font-mono-tabular text-slate-900 dark:text-slate-100">${p.autores.length}</dd>
                    </div>
                    <div>
                      <dt class="text-slate-500 dark:text-slate-400">Motor</dt>
                      <dd class="mt-0.5 font-semibold text-slate-900 dark:text-slate-100 truncate">${motorLabel}</dd>
                    </div>
                  </dl>
                  <div class="mt-3 flex items-center justify-between gap-2">
                    ${renderConfidence(p.confianca, p.antigo)}
                    <span class="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 whitespace-nowrap shrink-0">
                      <span>${p.melhor ? 'Detalhes' : 'Testar'}</span>
                      <span class="transition-transform duration-200 group-hover:translate-x-0.5">${icon('arrow-right', 'w-3.5 h-3.5')}</span>
                    </span>
                  </div>
                </div>
              </a>
            `
          })
          .join('')}
      </div>

      <p class="mt-5 text-xs text-slate-500 dark:text-slate-400">
        Última medição registrada em ${escapeHtml(ultima || '—')}.
      </p>
    </div>
  `
}

export function renderHomeView(state = { vendor: 'all', sort: 'fps' }) {
  const feitas = nativo.fatias.filter((f) => f.estado === 'feito').length
  const totalFatias = nativo.fatias.length
  const pctFatias = Math.round((feitas / totalFatias) * 100)
  const atual =
    nativo.fatias.find((f) => f.estado === 'bloqueada') ||
    nativo.fatias.find((f) => f.estado === 'andamento')

  const reais = dados.relatorios.filter((r) => !r.estudo)
  const pessoas = new Set(reais.map((r) => r.autor)).size
  const testadas = dados.placas.filter((p) => p.relatorios.length).length
  const placasSorted = filterAndSortGpus(dados.placas, { vendor: 'all', sort: 'fps' })
  const lider = placasSorted[0]?.melhor ? placasSorted[0] : null

  return `
    <div class="anim-enter">
      <!-- FULL-VIEWPORT HERO WITH 3D GPU BACKGROUND (No sidebar on Home) -->
      <section class="relative min-h-[calc(100vh-4rem)] w-full overflow-hidden bg-[#e9eff8] dark:bg-[#080d18] flex flex-col justify-between border-b border-slate-200 dark:border-slate-800/80">
        <!-- Full-bleed Three.js 3D GPU Background -->
        <div
          id="gpu-3d-bg"
          class="absolute inset-0 z-0 pointer-events-none"
          aria-hidden="true"
        ></div>

        <!-- Balanced radial/directional gradient so the 3D GPU shines on the right while typography stays crisp on the left -->
        <div
          class="absolute inset-0 z-10 pointer-events-none bg-gradient-to-r from-[#e9eff8]/95 via-[#e9eff8]/62 to-transparent dark:from-[#080d18]/95 dark:via-[#080d18]/60 dark:to-transparent"
          aria-hidden="true"
        ></div>

        <!-- Full-screen Hero Content -->
        <div class="relative z-20 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 flex flex-col justify-between">
          <div class="max-w-2xl my-auto">
            <div class="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-blue-600 dark:text-blue-400">
              ${icon('cpu', 'w-4 h-4')}
              <span>GambiarraLauncher · Study Academy</span>
            </div>

            <h1 class="mt-4 font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50 leading-[1.05] text-balance">
              Nativo em PC, não emulado.
            </h1>

            <p class="mt-5 text-base sm:text-lg text-slate-700 dark:text-slate-300 leading-relaxed max-w-xl">
              Pesquisa aberta para executar um título de Xbox Series como jogo nativo de Windows:
              medições reais por GPU, diagnósticos documentados e o avanço do motor D3D12 nativo sem material proprietário.
            </p>

            <div class="mt-8 flex flex-wrap items-center gap-3.5">
              <a href="/pesquisa/" data-link="/pesquisa/" class="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 text-sm font-semibold transition-colors whitespace-nowrap shrink-0">
                ${icon('book', 'w-4 h-4')}
                <span>Abrir Docs e Estudos</span>
              </a>
              <a href="/nativo/" data-link="/nativo/" class="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 hover:border-blue-600 dark:hover:border-blue-400 text-slate-900 dark:text-slate-100 text-sm font-semibold transition-colors whitespace-nowrap shrink-0">
                ${icon('layers', 'w-4 h-4')}
                <span>Projeto Native (${feitas}/${totalFatias})</span>
              </a>
              <a href="#medicoes-e-resultados" class="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0">
                <span>Ver medições abaixo</span>
                ${icon('arrow-right', 'w-4 h-4')}
              </a>
            </div>
          </div>

          <!-- Bottom Full-Width Telemetry & Native Strip -->
          <div class="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div class="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-px bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div class="bg-white/95 dark:bg-[#0b1120]/95 p-4">
                <div class="text-xs font-medium text-slate-500 dark:text-slate-400">Placas medidas</div>
                <div class="mt-1 font-mono-tabular text-2xl font-bold text-slate-900 dark:text-slate-50">${testadas}<span class="text-xs font-normal text-slate-500">/${dados.placas.length}</span></div>
              </div>
              <div class="bg-white/95 dark:bg-[#0b1120]/95 p-4">
                <div class="text-xs font-medium text-slate-500 dark:text-slate-400">Colaboradores</div>
                <div class="mt-1 font-mono-tabular text-2xl font-bold text-slate-900 dark:text-slate-50">${pessoas}</div>
              </div>
              <div class="bg-white/95 dark:bg-[#0b1120]/95 p-4">
                <div class="text-xs font-medium text-slate-500 dark:text-slate-400">Relatórios</div>
                <div class="mt-1 font-mono-tabular text-2xl font-bold text-slate-900 dark:text-slate-50">${reais.length}</div>
              </div>
              <div class="bg-white/95 dark:bg-[#0b1120]/95 p-4">
                <div class="text-xs font-medium text-slate-500 dark:text-slate-400">Melhor FPS real</div>
                <div class="mt-1 font-mono-tabular text-2xl font-bold text-slate-900 dark:text-slate-50">${lider ? fmtNum(lider.melhor.fps_real) : '—'}</div>
              </div>
            </div>

            <a href="/nativo/estado" data-link="/nativo/estado" class="lg:col-span-5 group rounded-xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0b1120]/95 p-4 hover:border-blue-600 dark:hover:border-blue-400 transition-colors flex flex-col justify-between">
              <div class="flex items-center justify-between gap-2">
                <span class="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
                  ${icon('layers', 'w-4 h-4')}
                  <span>Inicialização Native</span>
                </span>
                <span class="font-mono-tabular text-xs font-bold text-slate-900 dark:text-slate-100">${feitas}/${totalFatias} (${pctFatias}%)</span>
              </div>
              <div class="mt-2 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div class="h-full rounded-full bg-blue-600 dark:bg-blue-400" style="width:${pctFatias}%"></div>
              </div>
              <div class="mt-2 flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                <span class="truncate">
                  ${
                    atual
                      ? `Fatia ${escapeHtml(atual.id)} (${escapeHtml(atual.nome)}): ${atual.estado === 'bloqueada' ? 'bloqueio 0x887A0005' : 'em andamento'}`
                      : escapeHtml(nativo.marco)
                  }
                </span>
                <span class="text-blue-600 dark:text-blue-400 font-semibold shrink-0 inline-flex items-center gap-1">
                  <span>Estado</span>
                  ${icon('arrow-right', 'w-3.5 h-3.5')}
                </span>
              </div>
            </a>
          </div>
        </div>
      </section>

      <!-- MEASUREMENTS & RESULTS SECTION BELOW THE FULL-SCREEN HERO -->
      <section id="medicoes-e-resultados" class="bg-slate-50 dark:bg-[#090d16]">
        ${renderHomeMeasurements(state)}
      </section>
    </div>
  `
}
