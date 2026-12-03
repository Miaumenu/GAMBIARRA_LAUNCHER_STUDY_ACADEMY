import studyData from 'virtual:study-data'
import studyDocs from 'virtual:study-docs'
import { STUDY_CATALOG, resolveGpuSectionHash } from '../data/navigation.js'
import {
  buildResultsLedger,
  classifyResultStatus,
  getGpuStudyBundle,
  getRelatedGpusForProblem,
} from '../lib/studyLogic.js'
import {
  escapeHtml,
  escapeAttr,
  fmtNum,
  icon,
  PLATFORM_ACCENT,
  renderConfidence,
  renderStatusBadge,
} from '../lib/ui.js'

const { dados, nativo, colaboradores, trackerHtml, naoFunciona, receitasDetalhes, constantes } = studyData
const { NOME_PLATAFORMA, PLATAFORMAS } = constantes

const ROT_FATIA = {
  feito: { label: 'Pronta', cls: 'text-emerald-700 dark:text-emerald-400', glyph: '●' },
  andamento: { label: 'Em andamento', cls: 'text-blue-700 dark:text-blue-400', glyph: '◐' },
  bloqueada: { label: 'Bloqueada', cls: 'text-amber-700 dark:text-amber-400', glyph: '▲' },
  'a-fazer': { label: 'A fazer', cls: 'text-slate-500 dark:text-slate-400', glyph: '○' },
}

export function renderSelo(nivel, antigo = false) {
  return renderConfidence(nivel, antigo)
}

export function renderEstadoReceita(id) {
  const r = dados.receitas.find((x) => x.id === id)
  if (!r) return ''
  return `${renderConfidence(r.confianca, r.antigo)} <span class="text-xs text-slate-500 dark:text-slate-400 tabular-nums">· ${r.pessoas} ${r.pessoas === 1 ? 'pessoa' : 'pessoas'}</span>`
}

export function renderReproducoes(id) {
  const r = dados.receitas.find((x) => x.id === id)
  if (!r) return ''
  const rows = r.relatos
    .map((x) => {
      const pObj = dados.placas.find((p) => p.slug === x.placa)
      const nomePlaca = pObj ? pObj.nome : x.placa
      const quemHtml =
        x.quem === 'estudo do projeto'
          ? `<span>${escapeHtml(x.quem)}</span>`
          : `<a href="https://github.com/${escapeAttr(x.quem)}" target="_blank" rel="noopener noreferrer">${escapeHtml(x.quem)}</a>`
      const linkRel = x.url.startsWith('/')
        ? `<a href="${escapeAttr(x.url)}" data-link="${escapeAttr(x.url)}">ver no estudo</a>`
        : `<a href="${escapeAttr(x.url)}" target="_blank" rel="noopener noreferrer">ver relatório</a>`
      const resText =
        x.resultado === 'ok'
          ? '<span class="text-emerald-700 dark:text-emerald-400 font-semibold">● funcionou</span>'
          : '<span class="text-rose-700 dark:text-rose-400 font-semibold">✖ falhou</span>'
      return `
        <tr>
          <td class="data">${escapeHtml(x.data)}</td>
          <td>${quemHtml}</td>
          <td><a href="/placas/${escapeAttr(x.placa)}" data-link="/placas/${escapeAttr(x.placa)}">${escapeHtml(nomePlaca)}</a></td>
          <td>${escapeHtml(x.motor || '—')}</td>
          <td>${resText}</td>
          <td>${linkRel}</td>
        </tr>
      `
    })
    .join('')

  const faltaLinks = r.placas_sem_teste
    .map((s) => {
      const pObj = dados.placas.find((p) => p.slug === s)
      return `<a href="/placas/${escapeAttr(s)}" data-link="/placas/${escapeAttr(s)}">${escapeHtml(pObj ? pObj.nome : s)}</a>`
    })
    .join(', ')

  return `
    <div class="my-6 space-y-4">
      <div class="flex flex-wrap items-center gap-3 text-sm text-slate-600 dark:text-slate-300 font-sans">
        ${renderConfidence(r.confianca, r.antigo)}
        <span aria-hidden="true">·</span>
        <span class="tabular-nums">${r.pessoas} ${r.pessoas === 1 ? 'pessoa confirmou' : 'pessoas confirmaram'}</span>
        <span aria-hidden="true">·</span>
        <span>Vale para: <strong class="text-slate-900 dark:text-slate-100">${escapeHtml(r.nota)}</strong></span>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Data</th><th>Quem</th><th>Placa</th><th>Motor</th><th>Resultado</th><th>Relatório</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      ${
        r.placas_sem_teste.length
          ? `<p class="text-sm text-slate-600 dark:text-slate-400 font-sans">Falta testar em: ${faltaLinks}. Reproduziu? Inclua <code>receita: ${escapeHtml(r.id)}</code> no cabeçalho do relatório.</p>`
          : ''
      }
    </div>
  `
}

export function renderListaPlacas() {
  const grupos = PLATAFORMAS.map((plat) => {
    const lista = dados.placas
      .filter((x) => x.plataforma === plat)
      .sort((a, b) => (b.melhor?.fps_real ?? -1) - (a.melhor?.fps_real ?? -1))
    const acc = PLATFORM_ACCENT[plat] || PLATFORM_ACCENT.mac

    const cards = lista.length
      ? `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
          ${lista
            .map((p) => {
              const fpsStr = p.melhor ? fmtNum(p.melhor.fps_real) : '—'
              const pct = Math.min(100, ((p.melhor?.fps_real || 0) / dados.meta_fps) * 100)
              return `
                <a href="/placas/${escapeAttr(p.slug)}" data-link="/placas/${escapeAttr(p.slug)}" class="group block rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] p-5 hover:border-blue-600 dark:hover:border-blue-400 transition-colors no-underline!">
                  <div class="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 font-sans">
                    <span class="font-semibold ${acc.text}">${escapeHtml(acc.name)}${p.ficha ? ` · ${escapeHtml(p.ficha.arquitetura)}` : ''}</span>
                    ${p.ficha ? `<span class="font-mono-tabular">${escapeHtml(p.ficha.faixa)}</span>` : ''}
                  </div>
                  <h3 class="mt-2 font-display text-base font-bold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">${escapeHtml(p.nome)}</h3>
                  <p class="mt-1 text-xs text-slate-500 dark:text-slate-400 font-sans">
                    ${p.ficha ? `${escapeHtml(p.ficha.vram)} · ${p.ficha.mesh ? 'com' : 'sem'} mesh shaders · onda ${escapeHtml(p.ficha.onda)}` : 'Sem ficha técnica'}
                  </p>
                  <div class="mt-4 flex items-baseline gap-1.5">
                    <span class="font-mono-tabular text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">${fpsStr}</span>
                    <span class="text-xs text-slate-500 dark:text-slate-400 font-sans">/ ${dados.meta_fps} fps reais</span>
                  </div>
                  <div class="mt-2.5 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div class="h-full rounded-full bg-blue-600 dark:bg-blue-400" style="width:${pct}%"></div>
                  </div>
                  <div class="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 text-xs font-sans">
                    <div>${renderConfidence(p.confianca, p.antigo)}</div>
                    <span class="text-slate-500 dark:text-slate-400 tabular-nums">${p.autores.length} ${p.autores.length === 1 ? 'pessoa' : 'pessoas'} · ${p.relatorios.length} relato(s)</span>
                  </div>
                </a>
              `
            })
            .join('')}
        </div>`
      : `<p class="mt-3 text-sm text-slate-500 dark:text-slate-400 font-sans">Nenhum relatório enviado ainda. Quer ser o primeiro? Veja <a href="/colaborar/" data-link="/colaborar/">Como participar</a>.</p>`

    return `
      <section class="mt-8">
        <div class="flex items-center gap-2.5 pb-2 border-b border-slate-200 dark:border-slate-800">
          <span class="w-1.5 h-4 rounded-sm ${acc.bar}"></span>
          <h2 class="m-0! p-0! border-0! font-display text-base font-bold text-slate-900 dark:text-slate-100">${escapeHtml(NOME_PLATAFORMA[plat])}</h2>
          <span class="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">${lista.length} ${lista.length === 1 ? 'placa' : 'placas'}</span>
        </div>
        ${cards}
      </section>
    `
  })

  return `<div class="my-6">${grupos.join('')}</div>`
}

export function renderMatriz() {
  const headers = dados.placas
    .map(
      (p) =>
        `<th class="text-center!"><a href="/placas/${escapeAttr(p.slug)}" data-link="/placas/${escapeAttr(p.slug)}" class="no-underline! font-semibold">${escapeHtml(
          p.nome.replace('GeForce ', '').replace('Radeon ', '')
        )}</a></th>`
    )
    .join('')

  const rows = dados.receitas
    .map((rc) => {
      const cells = dados.placas
        .map((p) => {
          const item = p.receitas.find((x) => x.id === rc.id)
          if (!item || item.vale === false) {
            return `<td class="text-center! text-xs text-slate-400 dark:text-slate-500" title="Não se aplica">n/a</td>`
          }
          if (!item.relatos.length) {
            return `<td class="text-center! text-slate-400 dark:text-slate-500" title="Ainda não testada">—</td>`
          }
          if (item.relatos.some((x) => x.resultado === 'falhou')) {
            return `<td class="text-center! text-rose-600 dark:text-rose-400 font-semibold" title="Falhou">✖</td>`
          }
          return `<td class="text-center! text-emerald-600 dark:text-emerald-400 font-semibold" title="Funcionou">●</td>`
        })
        .join('')

      return `
        <tr>
          <td><a href="${escapeAttr(rc.link)}" data-link="${escapeAttr(rc.link)}">${escapeHtml(rc.id)} ${escapeHtml(rc.titulo)}</a></td>
          ${cells}
        </tr>
      `
    })
    .join('')

  return `
    <div class="my-6">
      <div class="table-wrap">
        <table>
          <thead><tr><th>Receita</th>${headers}</tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <p class="caption">Legenda: ● funcionou · ✖ falhou · — falta testar · n/a não se aplica à placa.</p>
    </div>
  `
}

export function renderPaginaPlaca(slug, { activeHash = '' } = {}) {
  const p = dados.placas.find((x) => x.slug === slug)
  if (!p) {
    return `
      <div class="py-12 text-center">
        <h1 class="font-display text-2xl font-bold">Placa não encontrada</h1>
        <p class="mt-2 text-slate-500 dark:text-slate-400">O identificador <code>${escapeHtml(slug)}</code> não existe no catálogo.</p>
        <a href="/placas/" data-link="/placas/" class="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium no-underline">Voltar para todas as placas</a>
      </div>
    `
  }

  const acc = PLATFORM_ACCENT[p.plataforma] || PLATFORM_ACCENT.mac
  const sim = (v) => (v === true ? 'Sim' : v === false ? 'Não' : '?')
  const bundle = getGpuStudyBundle(p, {
    allPlacas: dados.placas,
    naoFunciona,
    receitasDetalhes,
    studyCatalog: STUDY_CATALOG,
    nativo,
    metaFps: dados.meta_fps,
  })
  const {
    visaoGeral,
    configuracoes,
    testesDesempenho,
    compatibilidade,
    problemasSolucoes,
    estudosInvestigacoes,
    historicoDocumentacao,
  } = bundle

  const activeSectionId = resolveGpuSectionHash(activeHash)
  const isOpen = (secId) => activeSectionId === secId

  const renderTestUrl = (r, label = null) => {
    const text = label || r.titulo
    if (r.url?.startsWith('/')) {
      return `<a href="${escapeAttr(r.url)}" data-link="${escapeAttr(r.url)}" class="font-semibold">${escapeHtml(text)}</a>`
    }
    if (r.url) {
      return `<a href="${escapeAttr(r.url)}" target="_blank" rel="noopener noreferrer" class="font-semibold">${escapeHtml(text)}</a>`
    }
    return `<span class="font-semibold">${escapeHtml(text)}</span>`
  }

  const falhosCount = problemasSolucoes.relatoriosFalhos.length + problemasSolucoes.receitasFalhas.length
  const estudosTotal =
    estudosInvestigacoes.estudosRelacionados.length +
    estudosInvestigacoes.crossRefs.length +
    estudosInvestigacoes.relatoriosEmInvestigacao.length

  return `
    <div class="doc-prose" data-gpu-page="${escapeAttr(p.slug)}">
      <div class="flex flex-wrap items-center gap-2.5 text-xs font-semibold ${acc.text} font-sans">
        <span>${escapeHtml(NOME_PLATAFORMA[p.plataforma] || '?')}</span>
        ${p.ficha ? `<span aria-hidden="true">·</span><span>${escapeHtml(p.ficha.arquitetura)}</span><span aria-hidden="true">·</span><span class="font-mono-tabular">${escapeHtml(p.ficha.faixa)}</span>` : ''}
        <span>${renderStatusBadge(visaoGeral.situacaoStatus)}</span>
      </div>
      <h1 class="mt-2!">${escapeHtml(p.nome)}</h1>
      <p class="text-slate-600 dark:text-slate-300 font-sans! text-base!">
        Consolidado técnico completo a partir dos relatórios reais em <code>${escapeHtml(historicoDocumentacao.pastaColaborador)}</code> e da ficha em <code>dados/placas.json</code>.
      </p>

      <!-- Barra de indicadores principais -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden my-6 font-sans">
        <div class="bg-white dark:bg-[#0d1320] p-4">
          <div class="text-xs font-medium text-slate-500 dark:text-slate-400">Melhor resultado</div>
          <div class="mt-1.5 font-mono-tabular text-2xl font-bold text-slate-900 dark:text-slate-50">
            ${p.melhor ? fmtNum(p.melhor.fps_real) : '—'} <span class="text-xs font-normal text-slate-500 dark:text-slate-400">fps reais</span>
          </div>
          <div class="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            ${p.melhor?.fps_exibido && p.melhor.fps_exibido !== p.melhor.fps_real ? `${fmtNum(p.melhor.fps_exibido)} exibidos (frame gen)` : 'sem frame gen'}
          </div>
        </div>
        <div class="bg-white dark:bg-[#0d1320] p-4">
          <div class="text-xs font-medium text-slate-500 dark:text-slate-400">Situação atual</div>
          <div class="mt-2">${renderConfidence(p.confianca, p.antigo)}</div>
          <div class="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">${visaoGeral.autoresCount} pessoa(s) · ${visaoGeral.relatoriosCount} relato(s)</div>
        </div>
        <div class="bg-white dark:bg-[#0d1320] p-4">
          <div class="text-xs font-medium text-slate-500 dark:text-slate-400">Motores testados</div>
          <div class="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">${escapeHtml(visaoGeral.motores.join(' + ') || '—')}</div>
          <div class="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">Último teste: ${escapeHtml(visaoGeral.ultimo || '—')}</div>
        </div>
        <div class="bg-white dark:bg-[#0d1320] p-4">
          <div class="text-xs font-medium text-slate-500 dark:text-slate-400">Meta ${dados.meta_fps} fps</div>
          <div class="mt-1.5 font-mono-tabular text-2xl font-bold text-slate-900 dark:text-slate-50">${visaoGeral.metaPct}%</div>
          <div class="mt-2 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div class="h-full rounded-full bg-blue-600 dark:bg-blue-400" style="width:${visaoGeral.metaPct}%"></div>
          </div>
        </div>
      </div>

      <!-- Barra de controle para expandir/encolher blocos da placa -->
      <div class="flex flex-wrap items-center justify-between gap-3 my-4 font-sans">
        <p class="m-0! text-xs! font-sans! text-slate-500 dark:text-slate-400">
          Estrutura padronizada em 7 seções. Clique em qualquer bloco para abrir ou recolher.
        </p>
        <div class="flex items-center gap-2">
          <button
            type="button"
            data-gpu-expand-all
            class="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0d1320] text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-blue-600 dark:hover:border-blue-400 transition-colors cursor-pointer"
          >Expandir tudo</button>
          <button
            type="button"
            data-gpu-collapse-all
            class="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0d1320] text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-blue-600 dark:hover:border-blue-400 transition-colors cursor-pointer"
          >Encolher tudo</button>
        </div>
      </div>

      <div class="space-y-4 my-5 font-sans">
        <!-- 3.1 Visão geral -->
        <details id="visao-geral" data-gpu-accordion class="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] overflow-hidden scroll-mt-20" ${isOpen('visao-geral') ? 'open' : ''}>
          <summary class="flex items-center justify-between gap-2.5 px-4 sm:px-5 py-3.5 sm:py-4 cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden bg-slate-50/70 dark:bg-slate-900/40 hover:bg-slate-100/70 dark:hover:bg-slate-800/40 transition-colors">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                ${icon('layout-dashboard', 'w-4 h-4')}
              </div>
              <div class="min-w-0">
                <h2 class="m-0! p-0! border-0! font-display text-sm sm:text-base font-bold text-slate-900 dark:text-slate-50 leading-snug">3.1 Visão geral</h2>
                <p class="hidden sm:block m-0! text-xs! font-sans! text-slate-500 dark:text-slate-400 truncate">
                  Resumo técnico, situação consolidada e indicadores da GPU
                </p>
              </div>
            </div>
            <div class="flex items-center gap-2.5 shrink-0">
              ${renderStatusBadge(visaoGeral.situacaoStatus)}
              <span class="text-slate-400 transition-transform duration-150 group-open:rotate-180">${icon('chevron-down', 'w-4 h-4')}</span>
            </div>
          </summary>

          <div class="p-5 border-t border-slate-200 dark:border-slate-800 space-y-4 text-sm">
            ${
              visaoGeral.ficha
                ? `<p class="m-0! font-sans! text-slate-700 dark:text-slate-300 leading-relaxed">
                    A <strong>${escapeHtml(p.nome)}</strong> usa arquitetura <strong>${escapeHtml(visaoGeral.ficha.arquitetura)}</strong>, conta com <strong>${escapeHtml(visaoGeral.ficha.vram)}</strong> de VRAM, opera em onda <strong>${escapeHtml(visaoGeral.ficha.onda)}</strong>, ${visaoGeral.ficha.mesh ? 'possui mesh shaders em hardware' : 'não possui mesh shaders nativos (depende de emulação via compute)'} e está enquadrada na faixa alvo <strong>${escapeHtml(visaoGeral.ficha.faixa)}</strong>.
                  </p>`
                : `<div class="callout warning my-0!"><span class="callout-title">Ficha ausente</span><p class="m-0!">Esta placa ainda não tem ficha técnica preenchida em <code>dados/placas.json</code>.</p></div>`
            }
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div class="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-3">
                <div class="text-slate-500 dark:text-slate-400">Relatos registrados</div>
                <div class="mt-1 font-mono-tabular text-base font-bold text-slate-900 dark:text-slate-100">${visaoGeral.relatoriosCount}</div>
              </div>
              <div class="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-3">
                <div class="text-slate-500 dark:text-slate-400">Colaboradores ativos</div>
                <div class="mt-1 font-mono-tabular text-base font-bold text-slate-900 dark:text-slate-100">${visaoGeral.autoresCount}</div>
              </div>
              <div class="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-3">
                <div class="text-slate-500 dark:text-slate-400">Última atualização</div>
                <div class="mt-1 font-mono-tabular text-base font-bold text-slate-900 dark:text-slate-100">${escapeHtml(visaoGeral.ultimo || 'Sem registro')}</div>
              </div>
            </div>
          </div>
        </details>

        <!-- 3.2 Configurações -->
        <details id="configuracoes" data-gpu-accordion class="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] overflow-hidden scroll-mt-20" ${isOpen('configuracoes') ? 'open' : ''}>
          <summary class="flex items-center justify-between gap-2.5 px-4 sm:px-5 py-3.5 sm:py-4 cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden bg-slate-50/70 dark:bg-slate-900/40 hover:bg-slate-100/70 dark:hover:bg-slate-800/40 transition-colors">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                ${icon('settings', 'w-4 h-4')}
              </div>
              <div class="min-w-0">
                <h2 class="m-0! p-0! border-0! font-display text-sm sm:text-base font-bold text-slate-900 dark:text-slate-50 leading-snug">3.2 Configurações</h2>
                <p class="hidden sm:block m-0! text-xs! font-sans! text-slate-500 dark:text-slate-400 truncate">
                  Melhor configuração conhecida, receitas confirmadas e perfil alvo no Projeto Native
                </p>
              </div>
            </div>
            <div class="flex items-center gap-2.5 shrink-0">
              <span class="font-mono-tabular text-xs font-semibold text-slate-600 dark:text-slate-300">${configuracoes.confirmados.length} confirmada(s)</span>
              <span class="text-slate-400 transition-transform duration-150 group-open:rotate-180">${icon('chevron-down', 'w-4 h-4')}</span>
            </div>
          </summary>

          <div class="p-5 border-t border-slate-200 dark:border-slate-800 space-y-5">
            <div>
              <h3 class="mt-0! mb-2! font-display text-sm font-bold text-slate-900 dark:text-slate-100">Melhor configuração conhecida</h3>
              ${
                configuracoes.melhor
                  ? `<div class="callout tip my-0!">
                      <span class="callout-title">${escapeHtml(configuracoes.melhor.motor)} · ${escapeHtml(configuracoes.melhor.data)}</span>
                      <p class="font-sans! font-semibold text-slate-900 dark:text-slate-100 m-0!">
                        ${renderTestUrl(configuracoes.melhor)}
                      </p>
                      <p class="font-sans! text-sm! text-slate-600 dark:text-slate-300 mt-1! mb-0!">Autor: ${escapeHtml(configuracoes.melhor.autor)}${configuracoes.melhor.fork && !configuracoes.melhor.estudo ? ` · Fork: ${escapeHtml(configuracoes.melhor.fork)}` : ''}</p>
                      ${configuracoes.melhor.repetir ? `<p class="font-sans! text-sm! mt-2! mb-0!"><strong>Como repetir:</strong> ${escapeHtml(configuracoes.melhor.repetir)}</p>` : ''}
                    </div>`
                  : `<p class="m-0! text-sm! font-sans! text-slate-500 dark:text-slate-400">Ainda sem medição de FPS registrada para esta placa.</p>`
              }
            </div>

            ${
              configuracoes.confirmados.length
                ? `<div class="space-y-2">
                    <h3 class="mt-0! mb-2! font-display text-sm font-bold text-slate-900 dark:text-slate-100">Receitas aplicadas com sucesso</h3>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                      ${configuracoes.confirmados
                        .map(
                          (gp) => `
                          <div class="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-3.5">
                            <div class="flex items-center justify-between gap-2">
                              <a href="${escapeAttr(gp.link)}" data-link="${escapeAttr(gp.link)}" class="text-sm font-bold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 no-underline!">${escapeHtml(gp.id)} · ${escapeHtml(gp.titulo)}</a>
                              ${renderStatusBadge(gp.statusKey)}
                            </div>
                            <p class="mt-1.5! mb-0! text-xs! font-sans! text-slate-600 dark:text-slate-300">${escapeHtml(gp.solucao)}</p>
                          </div>
                        `
                        )
                        .join('')}
                    </div>
                  </div>`
                : ''
            }

            ${
              configuracoes.pendentes.length
                ? `<div class="space-y-2">
                    <h3 class="mt-0! mb-2! font-display text-sm font-bold text-slate-900 dark:text-slate-100">Receitas aplicáveis aguardando teste</h3>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                      ${configuracoes.pendentes
                        .map(
                          (gp) => `
                          <div class="rounded-lg border border-slate-200 dark:border-slate-800 p-3.5">
                            <div class="flex items-center justify-between gap-2">
                              <a href="${escapeAttr(gp.link)}" data-link="${escapeAttr(gp.link)}" class="text-sm font-semibold">${escapeHtml(gp.id)} · ${escapeHtml(gp.titulo)}</a>
                              ${renderStatusBadge('nao-testado')}
                            </div>
                            <p class="mt-1.5! mb-0! text-xs! font-sans! text-slate-600 dark:text-slate-400">${escapeHtml(gp.solucao)}</p>
                          </div>
                        `
                        )
                        .join('')}
                    </div>
                  </div>`
                : ''
            }

            ${
              configuracoes.alvoNativo
                ? `<div class="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-4">
                    <div class="flex items-center justify-between gap-2 mb-2">
                      <span class="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">Alvo no Projeto Native (${escapeHtml(configuracoes.alvoNativo.placa)})</span>
                      <a href="/nativo/alvos" data-link="/nativo/alvos" class="text-xs font-medium">Ver alvos Native</a>
                    </div>
                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div><span class="text-slate-500 dark:text-slate-400 block">Shaders</span><strong class="text-slate-900 dark:text-slate-100">${escapeHtml(configuracoes.alvoNativo.shaders)}</strong></div>
                      <div><span class="text-slate-500 dark:text-slate-400 block">Ampliação</span><strong class="text-slate-900 dark:text-slate-100">${escapeHtml(configuracoes.alvoNativo.ampliacao)}</strong></div>
                      <div><span class="text-slate-500 dark:text-slate-400 block">Ray tracing</span><strong class="text-slate-900 dark:text-slate-100">${escapeHtml(configuracoes.alvoNativo.rt)}</strong></div>
                      <div><span class="text-slate-500 dark:text-slate-400 block">VRAM</span><strong class="text-slate-900 dark:text-slate-100">${escapeHtml(configuracoes.alvoNativo.vram)}</strong></div>
                    </div>
                  </div>`
                : ''
            }
          </div>
        </details>

        <!-- 3.3 Testes e desempenho -->
        <details id="testes-desempenho" data-gpu-accordion class="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] overflow-hidden scroll-mt-20" ${isOpen('testes-desempenho') ? 'open' : ''}>
          <summary class="flex items-center justify-between gap-2.5 px-4 sm:px-5 py-3.5 sm:py-4 cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden bg-slate-50/70 dark:bg-slate-900/40 hover:bg-slate-100/70 dark:hover:bg-slate-800/40 transition-colors">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                ${icon('gauge', 'w-4 h-4')}
              </div>
              <div class="min-w-0">
                <h2 class="m-0! p-0! border-0! font-display text-sm sm:text-base font-bold text-slate-900 dark:text-slate-50 leading-snug">3.3 Testes e desempenho</h2>
                <p class="hidden sm:block m-0! text-xs! font-sans! text-slate-500 dark:text-slate-400 truncate">
                  FPS real, frame gen exibido, sessões medidas e comparativo com GPUs equivalentes
                </p>
              </div>
            </div>
            <div class="flex items-center gap-2.5 shrink-0">
              <span class="font-mono-tabular text-xs font-semibold text-slate-600 dark:text-slate-300">${testesDesempenho.melhor ? `${fmtNum(testesDesempenho.melhor.fps_real)} fps` : 'Sem FPS medido'}</span>
              <span class="text-slate-400 transition-transform duration-150 group-open:rotate-180">${icon('chevron-down', 'w-4 h-4')}</span>
            </div>
          </summary>

          <div class="p-5 border-t border-slate-200 dark:border-slate-800 space-y-5">
            ${
              testesDesempenho.relatoriosOk.length
                ? `<div class="space-y-2">
                    <h3 class="mt-0! mb-2! font-display text-sm font-bold text-slate-900 dark:text-slate-100">Execuções bem-sucedidas registradas (${testesDesempenho.relatoriosOk.length})</h3>
                    <div class="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                      ${testesDesempenho.relatoriosOk
                        .map(
                          (r) => `
                          <div class="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs bg-slate-50/40 dark:bg-slate-900/30">
                            <div class="min-w-0 flex items-center gap-2">
                              <span class="font-mono-tabular text-slate-500 dark:text-slate-400">${escapeHtml(r.data)}</span>
                              ${renderTestUrl(r)}
                            </div>
                            <div class="flex items-center gap-2 shrink-0">
                              <span class="font-mono-tabular font-semibold text-slate-800 dark:text-slate-200">
                                ${r.fps_real != null ? `${fmtNum(r.fps_real)} fps reais` : escapeHtml(r.motor || '—')}
                              </span>
                              ${renderStatusBadge(classifyResultStatus(r.estado === 'estudo' ? 'estudo' : r.resultado))}
                            </div>
                          </div>
                        `
                        )
                        .join('')}
                    </div>
                  </div>`
                : `<p class="m-0! text-sm! font-sans! text-slate-500 dark:text-slate-400">Ainda não há medição funcional concluída nesta GPU.</p>`
            }

            ${
              testesDesempenho.comparativos.length
                ? `<div class="space-y-2">
                    <h3 class="mt-0! mb-2! font-display text-sm font-bold text-slate-900 dark:text-slate-100">Comparativo com placas da mesma família</h3>
                    <div class="table-wrap my-0!">
                      <table>
                        <thead><tr><th>Placa</th><th>Em comum</th><th class="n">Melhor FPS</th><th class="n">Relatos</th></tr></thead>
                        <tbody>
                          ${testesDesempenho.comparativos
                            .map(
                              (c) => `
                              <tr>
                                <td><a href="/placas/${escapeAttr(c.slug)}" data-link="/placas/${escapeAttr(c.slug)}">${escapeHtml(c.nome)}</a></td>
                                <td class="text-xs">${escapeHtml(c.shared.join(', '))}</td>
                                <td class="n">${c.melhorFps != null ? `${fmtNum(c.melhorFps)} fps` : '—'}</td>
                                <td class="n">${c.relatoriosCount}</td>
                              </tr>
                            `
                            )
                            .join('')}
                        </tbody>
                      </table>
                    </div>
                  </div>`
                : ''
            }
          </div>
        </details>

        <!-- 3.4 Compatibilidade -->
        <details id="compatibilidade" data-gpu-accordion class="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] overflow-hidden scroll-mt-20" ${isOpen('compatibilidade') ? 'open' : ''}>
          <summary class="flex items-center justify-between gap-2.5 px-4 sm:px-5 py-3.5 sm:py-4 cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden bg-slate-50/70 dark:bg-slate-900/40 hover:bg-slate-100/70 dark:hover:bg-slate-800/40 transition-colors">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                ${icon('shield-check', 'w-4 h-4')}
              </div>
              <div class="min-w-0">
                <h2 class="m-0! p-0! border-0! font-display text-sm sm:text-base font-bold text-slate-900 dark:text-slate-50 leading-snug">3.4 Compatibilidade</h2>
                <p class="hidden sm:block m-0! text-xs! font-sans! text-slate-500 dark:text-slate-400 truncate">
                  Recursos de hardware suportados, limitações conhecidas e receitas aplicáveis
                </p>
              </div>
            </div>
            <div class="flex items-center gap-2.5 shrink-0">
              <span class="font-mono-tabular text-xs font-semibold text-slate-600 dark:text-slate-300">${compatibilidade.ficha ? escapeHtml(compatibilidade.ficha.vram) : 'Sem ficha'}</span>
              <span class="text-slate-400 transition-transform duration-150 group-open:rotate-180">${icon('chevron-down', 'w-4 h-4')}</span>
            </div>
          </summary>

          <div class="p-5 border-t border-slate-200 dark:border-slate-800 space-y-5">
            ${
              compatibilidade.ficha
                ? `<div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    <div class="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 p-3">
                      <div class="text-xs text-slate-500 dark:text-slate-400">Mesh shaders</div>
                      <div class="mt-1 text-sm font-semibold ${compatibilidade.ficha.mesh ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}">${sim(compatibilidade.ficha.mesh)}</div>
                    </div>
                    <div class="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 p-3">
                      <div class="text-xs text-slate-500 dark:text-slate-400">Tamanho de onda</div>
                      <div class="mt-1 text-sm font-semibold font-mono-tabular">${escapeHtml(compatibilidade.ficha.onda)}</div>
                    </div>
                    <div class="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 p-3">
                      <div class="text-xs text-slate-500 dark:text-slate-400">VRAM</div>
                      <div class="mt-1 text-sm font-semibold font-mono-tabular">${escapeHtml(compatibilidade.ficha.vram)}</div>
                    </div>
                    <div class="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 p-3">
                      <div class="text-xs text-slate-500 dark:text-slate-400">Resizable BAR</div>
                      <div class="mt-1 text-sm font-semibold ${compatibilidade.ficha.rebar ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}">${sim(compatibilidade.ficha.rebar)}</div>
                    </div>
                    <div class="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 p-3">
                      <div class="text-xs text-slate-500 dark:text-slate-400">Frame gen</div>
                      <div class="mt-1 text-sm font-semibold">${escapeHtml(compatibilidade.ficha.frame_gen)}</div>
                    </div>
                    <div class="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 p-3">
                      <div class="text-xs text-slate-500 dark:text-slate-400">Faixa alvo</div>
                      <div class="mt-1 text-sm font-semibold font-mono-tabular">${escapeHtml(compatibilidade.ficha.faixa)}</div>
                    </div>
                  </div>`
                : ''
            }

            ${
              compatibilidade.limitacoes.length
                ? `<div>
                    <h3 class="mt-0! mb-2! font-display text-sm font-bold text-slate-900 dark:text-slate-100">Limitações identificadas pelo hardware</h3>
                    <ul class="m-0! pl-4! space-y-1 text-xs font-sans! text-slate-700 dark:text-slate-300">
                      ${compatibilidade.limitacoes.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}
                    </ul>
                  </div>`
                : `<p class="m-0! text-xs! font-sans! text-slate-500 dark:text-slate-400">O hardware possui suporte nativo aos principais requisitos D3D12 (mesh shaders e ReBAR).</p>`
            }

            ${
              compatibilidade.naoAplicaveis.length
                ? `<p class="m-0! text-xs! font-sans! text-slate-500 dark:text-slate-400">Receitas que não se aplicam a esta placa: ${compatibilidade.naoAplicaveis
                    .map((r) => `<a href="${escapeAttr(r.link)}" data-link="${escapeAttr(r.link)}">${escapeHtml(r.id)}</a> (${escapeHtml(r.nota)})`)
                    .join(', ')}.</p>`
                : ''
            }
          </div>
        </details>

        <!-- 3.5 Problemas e soluções -->
        <details id="problemas-solucoes" data-gpu-accordion class="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] overflow-hidden scroll-mt-20" ${isOpen('problemas-solucoes') ? 'open' : ''}>
          <summary class="flex items-center justify-between gap-2.5 px-4 sm:px-5 py-3.5 sm:py-4 cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden bg-slate-50/70 dark:bg-slate-900/40 hover:bg-slate-100/70 dark:hover:bg-slate-800/40 transition-colors">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                ${icon('bug', 'w-4 h-4')}
              </div>
              <div class="min-w-0">
                <h2 class="m-0! p-0! border-0! font-display text-sm sm:text-base font-bold text-slate-900 dark:text-slate-50 leading-snug">3.5 Problemas e soluções</h2>
                <p class="hidden sm:block m-0! text-xs! font-sans! text-slate-500 dark:text-slate-400 truncate">
                  Problemas vinculados, receitas aplicáveis, falhas registradas e soluções descartadas
                </p>
              </div>
            </div>
            <div class="flex items-center gap-2.5 shrink-0">
              <span class="font-mono-tabular text-xs font-semibold text-slate-600 dark:text-slate-300">${problemasSolucoes.problemas.length} receita(s) · ${falhosCount} falha(s)</span>
              <span class="text-slate-400 transition-transform duration-150 group-open:rotate-180">${icon('chevron-down', 'w-4 h-4')}</span>
            </div>
          </summary>

          <div class="p-5 border-t border-slate-200 dark:border-slate-800 space-y-5">
            ${
              problemasSolucoes.problemas.length
                ? `<div class="space-y-2.5">
                    <h3 class="mt-0! mb-2! font-display text-sm font-bold text-slate-900 dark:text-slate-100">Problemas tratados e receitas aplicáveis</h3>
                    ${problemasSolucoes.problemas
                      .map(
                        (gp) => `
                        <div class="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-4">
                          <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-slate-800/80">
                            <a href="${escapeAttr(gp.link)}" data-link="${escapeAttr(gp.link)}" class="inline-flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 no-underline!">
                              ${icon('wrench', 'w-4 h-4 text-blue-600 dark:text-blue-400')}
                              <span>${escapeHtml(gp.id)} · ${escapeHtml(gp.titulo)}</span>
                            </a>
                            ${renderStatusBadge(gp.statusKey)}
                          </div>
                          <div class="mt-2.5 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                            <div>
                              <div class="font-semibold text-slate-700 dark:text-slate-200">Problema relacionado</div>
                              <p class="mt-0.5! mb-0! text-slate-600 dark:text-slate-300 font-sans! text-xs!">${escapeHtml(gp.problema)}</p>
                              ${gp.problemLink ? `<a href="${escapeAttr(gp.problemLink)}" data-link="${escapeAttr(gp.problemLink)}" class="inline-block mt-1 text-xs font-medium">Ver página do problema</a>` : ''}
                            </div>
                            <div>
                              <div class="font-semibold text-slate-700 dark:text-slate-200">Solução / receita</div>
                              <p class="mt-0.5! mb-0! text-slate-600 dark:text-slate-300 font-sans! text-xs!">${escapeHtml(gp.solucao)}</p>
                            </div>
                          </div>
                        </div>
                      `
                      )
                      .join('')}
                  </div>`
                : ''
            }

            ${
              falhosCount > 0
                ? `<div class="space-y-2">
                    <h3 class="mt-0! mb-2! font-display text-sm font-bold text-rose-700 dark:text-rose-400">Falhas registradas diretamente nesta placa</h3>
                    <div class="divide-y divide-slate-200 dark:divide-slate-800 border border-rose-200/70 dark:border-rose-900/50 rounded-lg overflow-hidden">
                      ${problemasSolucoes.relatoriosFalhos
                        .map(
                          (r) => `
                          <div class="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs bg-rose-50/40 dark:bg-rose-950/20">
                            <div>
                              <span class="font-mono-tabular text-slate-500 dark:text-slate-400 mr-2">${escapeHtml(r.data)}</span>
                              ${renderTestUrl(r)}
                            </div>
                            ${renderStatusBadge('reprovado', `Reprovado (${r.autor})`)}
                          </div>
                        `
                        )
                        .join('')}
                      ${problemasSolucoes.receitasFalhas
                        .map(
                          (rc) => `
                          <div class="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs bg-rose-50/40 dark:bg-rose-950/20">
                            <a href="${escapeAttr(rc.link)}" data-link="${escapeAttr(rc.link)}" class="font-semibold">${escapeHtml(rc.id)} · ${escapeHtml(rc.titulo)}</a>
                            ${renderStatusBadge('reprovado')}
                          </div>
                        `
                        )
                        .join('')}
                    </div>
                  </div>`
                : ''
            }

            ${
              problemasSolucoes.descartadosRelacionados.length
                ? `<div class="space-y-2">
                    <h3 class="mt-0! mb-2! font-display text-sm font-bold text-slate-900 dark:text-slate-100">Abordagens descartadas relevantes (${problemasSolucoes.descartadosRelacionados.length})</h3>
                    <div class="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                      ${problemasSolucoes.descartadosRelacionados
                        .map(
                          (d) => `
                          <div class="grid grid-cols-1 lg:grid-cols-[1.1fr_1.1fr_auto] items-start lg:items-center gap-2.5 px-4 py-3 text-xs">
                            <div class="flex items-start gap-2">
                              <span class="text-rose-600 dark:text-rose-400 mt-0.5">${icon('x-circle', 'w-3.5 h-3.5')}</span>
                              <div>
                                <div class="font-semibold text-slate-900 dark:text-slate-100">${escapeHtml(d.tentado)}</div>
                                <div class="text-[11px] text-slate-500 dark:text-slate-400">${escapeHtml(d.escopo)}</div>
                              </div>
                            </div>
                            <div class="text-slate-600 dark:text-slate-300 pl-5 lg:pl-0">${escapeHtml(d.resultado)}</div>
                            <div class="pl-5 lg:pl-0 shrink-0">
                              ${
                                d.refLink && d.refLabel
                                  ? `<a href="${escapeAttr(d.refLink)}" data-link="${escapeAttr(d.refLink)}" class="inline-flex items-center gap-1 font-medium whitespace-nowrap">${icon('book', 'w-3.5 h-3.5')}<span>${escapeHtml(d.refLabel)}</span></a>`
                                  : ''
                              }
                            </div>
                          </div>
                        `
                        )
                        .join('')}
                    </div>
                  </div>`
                : ''
            }
          </div>
        </details>

        <!-- 3.6 Estudos e investigações -->
        <details id="estudos-investigacoes" data-gpu-accordion class="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] overflow-hidden scroll-mt-20" ${isOpen('estudos-investigacoes') ? 'open' : ''}>
          <summary class="flex items-center justify-between gap-2.5 px-4 sm:px-5 py-3.5 sm:py-4 cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden bg-slate-50/70 dark:bg-slate-900/40 hover:bg-slate-100/70 dark:hover:bg-slate-800/40 transition-colors">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                ${icon('microscope', 'w-4 h-4')}
              </div>
              <div class="min-w-0">
                <h2 class="m-0! p-0! border-0! font-display text-sm sm:text-base font-bold text-slate-900 dark:text-slate-50 leading-snug">3.6 Estudos e investigações</h2>
                <p class="hidden sm:block m-0! text-xs! font-sans! text-slate-500 dark:text-slate-400 truncate">
                  Placas equivalentes, documentos técnicos vinculados e investigações em andamento
                </p>
              </div>
            </div>
            <div class="flex items-center gap-2.5 shrink-0">
              <span class="font-mono-tabular text-xs font-semibold text-blue-600 dark:text-blue-400">${estudosTotal} item(ns)</span>
              <span class="text-slate-400 transition-transform duration-150 group-open:rotate-180">${icon('chevron-down', 'w-4 h-4')}</span>
            </div>
          </summary>

          <div class="p-5 border-t border-slate-200 dark:border-slate-800 space-y-6">
            ${
              estudosInvestigacoes.relatoriosEmInvestigacao.length
                ? `<div>
                    <h3 class="mt-0! mb-2! font-display text-sm font-bold text-slate-900 dark:text-slate-100">Investigações em andamento nesta placa</h3>
                    <div class="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                      ${estudosInvestigacoes.relatoriosEmInvestigacao
                        .map(
                          (r) => `
                          <div class="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs">
                            <div>
                              <span class="font-mono-tabular text-slate-500 dark:text-slate-400 mr-2">${escapeHtml(r.data)}</span>
                              ${renderTestUrl(r)}
                            </div>
                            ${renderStatusBadge('investigacao')}
                          </div>
                        `
                        )
                        .join('')}
                    </div>
                  </div>`
                : ''
            }

            ${
              estudosInvestigacoes.crossRefs.length
                ? `<div>
                    <h3 class="mt-0! mb-2! font-display text-sm font-bold text-slate-900 dark:text-slate-100">Referências a placas parecidas</h3>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                      ${estudosInvestigacoes.crossRefs
                        .map(
                          (ref) => `
                          <a href="/placas/${escapeAttr(ref.slug)}" data-link="/placas/${escapeAttr(ref.slug)}" class="group/card block rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-3.5 hover:border-blue-600 dark:hover:border-blue-400 transition-colors no-underline!">
                            <div class="flex items-center justify-between gap-2">
                              <span class="font-display text-sm font-bold text-slate-900 dark:text-slate-100 group-hover/card:text-blue-600 dark:group-hover/card:text-blue-400">${escapeHtml(ref.nome)}</span>
                              <span class="font-mono-tabular text-xs font-semibold text-slate-600 dark:text-slate-300">${ref.melhorFps != null ? `${fmtNum(ref.melhorFps)} fps` : `${ref.relatoriosCount} relato(s)`}</span>
                            </div>
                            <div class="mt-1.5 text-xs text-emerald-700 dark:text-emerald-400">
                              <strong>Em comum:</strong> ${escapeHtml(ref.shared.join(' · '))}
                            </div>
                            ${
                              ref.diffs.length
                                ? `<div class="mt-1 text-xs text-amber-700 dark:text-amber-300">
                                     <strong>Diferença:</strong> ${escapeHtml(ref.diffs.join(' · '))}
                                   </div>`
                                : ''
                            }
                          </a>
                        `
                        )
                        .join('')}
                    </div>
                  </div>`
                : ''
            }

            ${
              estudosInvestigacoes.estudosRelacionados.length
                ? `<div>
                    <h3 class="mt-0! mb-2! font-display text-sm font-bold text-slate-900 dark:text-slate-100">Estudos técnicos relacionados</h3>
                    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      ${estudosInvestigacoes.estudosRelacionados
                        .map((st) => {
                          const doc = studyDocs[st.link]
                          return `
                            <a href="${escapeAttr(st.link)}" data-link="${escapeAttr(st.link)}" class="group/st flex items-start gap-2.5 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 hover:border-blue-600 dark:hover:border-blue-400 transition-colors no-underline!">
                              <div class="w-7 h-7 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0d1320] flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                                ${icon(st.ic, 'w-3.5 h-3.5')}
                              </div>
                              <div class="min-w-0">
                                <div class="text-[10px] font-medium text-slate-500 dark:text-slate-400">${escapeHtml(st.groupLabel)}</div>
                                <div class="text-xs font-semibold text-slate-900 dark:text-slate-100 group-hover/st:text-blue-600 dark:group-hover/st:text-blue-400 leading-snug">${escapeHtml(doc?.title || st.title)}</div>
                              </div>
                            </a>
                          `
                        })
                        .join('')}
                    </div>
                  </div>`
                : ''
            }
          </div>
        </details>

        <!-- 3.7 Histórico e documentação -->
        <details id="historico-documentacao" data-gpu-accordion class="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] overflow-hidden scroll-mt-20" ${isOpen('historico-documentacao') ? 'open' : ''}>
          <summary class="flex items-center justify-between gap-2.5 px-4 sm:px-5 py-3.5 sm:py-4 cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden bg-slate-50/70 dark:bg-slate-900/40 hover:bg-slate-100/70 dark:hover:bg-slate-800/40 transition-colors">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                ${icon('history', 'w-4 h-4')}
              </div>
              <div class="min-w-0">
                <h2 class="m-0! p-0! border-0! font-display text-sm sm:text-base font-bold text-slate-900 dark:text-slate-50 leading-snug">3.7 Histórico e documentação</h2>
                <p class="hidden sm:block m-0! text-xs! font-sans! text-slate-500 dark:text-slate-400 truncate">
                  Todos os relatos enviados na pasta da placa e instruções de envio
                </p>
              </div>
            </div>
            <div class="flex items-center gap-2.5 shrink-0">
              <span class="font-mono-tabular text-xs font-semibold text-slate-600 dark:text-slate-300">${historicoDocumentacao.relatorios.length} relato(s)</span>
              <span class="text-slate-400 transition-transform duration-150 group-open:rotate-180">${icon('chevron-down', 'w-4 h-4')}</span>
            </div>
          </summary>

          <div class="p-5 border-t border-slate-200 dark:border-slate-800 space-y-4">
            ${
              historicoDocumentacao.relatorios.length
                ? `<div class="table-wrap my-0!">
                    <table>
                      <thead><tr><th>Data</th><th>Colaborador</th><th>Teste</th><th>Motor</th><th class="n">FPS reais</th><th class="n">Exibidos</th><th>Classificação</th></tr></thead>
                      <tbody>
                        ${historicoDocumentacao.relatorios
                          .map((r) => {
                            const autorHtml = r.estudo
                              ? `<span>${escapeHtml(r.autor)}</span>`
                              : `<a href="https://github.com/${escapeAttr(r.autor)}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.autor)}</a>`
                            const stKey = classifyResultStatus(r.estado === 'estudo' ? 'estudo' : r.resultado)
                            return `
                              <tr class="${r.antigo ? 'opacity-60' : ''}">
                                <td class="data">${escapeHtml(r.data)}</td>
                                <td>${autorHtml}</td>
                                <td>${renderTestUrl(r)}</td>
                                <td>${escapeHtml(r.motor)}</td>
                                <td class="n">${r.fps_real != null ? fmtNum(r.fps_real) : '—'}</td>
                                <td class="n">${r.fps_exibido != null ? fmtNum(r.fps_exibido) : '—'}</td>
                                <td>${renderStatusBadge(stKey, r.estado)}</td>
                              </tr>
                            `
                          })
                          .join('')}
                      </tbody>
                    </table>
                  </div>`
                : `<p class="m-0! text-xs! font-sans! text-slate-500 dark:text-slate-400">Nenhum relatório enviado nesta pasta ainda.</p>`
            }
            <p class="m-0! text-xs! text-slate-500 dark:text-slate-400 font-sans!">
              Testou nesta placa? Envie um relatório em <code>${escapeHtml(historicoDocumentacao.pastaColaborador)}&lt;seu-login&gt;/AAAA-MM-DD_HHMM_nome-curto.md</code> seguindo as <a href="/colaborar/regras" data-link="/colaborar/regras">regras</a> e o <a href="/colaborar/protocolo" data-link="/colaborar/protocolo">protocolo de testes</a>.
            </p>
          </div>
        </details>
      </div>
    </div>
  `
}

export function renderNativoPainel(secao = 'tudo') {
  const ve = (...names) => secao === 'tudo' || names.includes(secao)
  const feitas = nativo.fatias.filter((f) => f.estado === 'feito').length
  const total = nativo.fatias.length
  const pct = Math.round((feitas / total) * 100)
  const tipos = Object.entries(nativo.porTipo).sort((a, b) => b[1] - a[1])
  const maxTipo = Math.max(...tipos.map((t) => t[1]), 1)

  const paginas = [
    { t: 'Por que nativo', d: 'Emulação e nativo lado a lado: memória, listas, cercas e shaders.', l: '/nativo/por-que', ic: 'scale' },
    { t: 'Arquitetura', d: 'Superfície D3D12.X, memória, os 3 remendos, shaders, formatos e ray tracing.', l: '/nativo/mapeado', ic: 'layers' },
    { t: 'Decisões e auditorias', d: 'As 12 decisões de arquitetura e o processo que garante a regra do zero.', l: '/nativo/decisoes', ic: 'shield' },
    { t: 'Resultados medidos', d: '5,5 a 7,4 vezes menos tempo de GPU e 6,5 vezes menos listas por quadro.', l: '/nativo/resultados', ic: 'chart' },
    { t: 'Roteiro e fatias', d: 'As 8 fatias, o estado de cada uma e o que já foi entregue.', l: '/nativo/roteiro', ic: 'checklist' },
    { t: 'Pendências', d: 'Lista-mestra do que falta mapear, com a forma de resolver cada item.', l: '/nativo/a-mapear', ic: 'file' },
    { t: 'Alvo por placa', d: 'O plano da RTX e o ajuste para a RX 550.', l: '/nativo/alvos', ic: 'cpu' },
    { t: 'Estado e bloqueio', d: 'Onde estamos e o que impede o próximo passo.', l: '/nativo/estado', ic: 'alert' },
    { t: 'Diário da sessão', d: 'Da emulação à virada nativa, com o que foi descartado.', l: '/nativo/diario-sessao', ic: 'book' },
  ]

  const blocks = []

  if (ve('resumo')) {
    blocks.push(`
      <div class="grid grid-cols-1 md:grid-cols-12 gap-4 my-6 font-sans">
        <div class="md:col-span-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] p-5">
          <div class="flex items-baseline gap-2.5">
            <span class="font-mono-tabular text-4xl font-bold text-slate-900 dark:text-slate-50">${feitas}</span>
            <span class="text-sm text-slate-500 dark:text-slate-400">de ${total} fatias concluídas (${pct}%)</span>
          </div>
          <div class="my-3.5 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div class="h-full rounded-full bg-blue-600 dark:bg-blue-400" style="width:${pct}%"></div>
          </div>
          <div class="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300">
            <span class="text-emerald-600 dark:text-emerald-400 mt-0.5">${icon('check-circle', 'w-4 h-4')}</span>
            <span>${escapeHtml(nativo.marco)}</span>
          </div>
        </div>
        <div class="md:col-span-5 rounded-lg border border-amber-300/70 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-950/20 p-5">
          <div class="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300">
            ${icon('alert', 'w-4 h-4')}
            <span>Bloqueio atual</span>
          </div>
          <p class="mt-2! mb-3! text-sm! font-sans! leading-relaxed text-slate-800 dark:text-slate-200">${escapeHtml(nativo.bloqueio)}</p>
          <a href="/nativo/a-mapear#_0-bloqueio-atual" data-link="/nativo/a-mapear#_0-bloqueio-atual" class="text-sm font-semibold">Ver o que falta para destravar</a>
        </div>
      </div>
    `)
  }

  if (ve('fatias')) {
    blocks.push(`
      <p class="text-sm text-slate-600 dark:text-slate-400 font-sans!">Cada fatia tem critério objetivo de conclusão e validação offline sem precisar abrir o título.</p>
      <div class="my-4 border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden font-sans">
        ${nativo.fatias
          .map((f) => {
            const st = ROT_FATIA[f.estado] || ROT_FATIA['a-fazer']
            return `
              <div class="grid grid-cols-[68px_1fr_auto] items-center gap-3 px-4 py-3 bg-white dark:bg-[#0d1320]">
                <span class="font-mono-tabular text-xs font-semibold text-slate-500 dark:text-slate-400">Fatia ${escapeHtml(f.id)}</span>
                <div class="min-w-0">
                  <div class="text-sm font-semibold text-slate-900 dark:text-slate-100">${escapeHtml(f.nome)}</div>
                  <div class="text-xs text-slate-500 dark:text-slate-400">${escapeHtml(f.detalhe)}</div>
                </div>
                <span class="inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${st.cls}">
                  <span aria-hidden="true">${st.glyph}</span><span>${escapeHtml(st.label)}</span>
                </span>
              </div>
            `
          })
          .join('')}
      </div>
    `)
  }

  if (ve('numeros')) {
    blocks.push(`
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden my-6 font-sans">
        ${nativo.numeros
          .map(
            (n) => `
            <div class="bg-white dark:bg-[#0d1320] p-4">
              <div class="font-mono-tabular text-2xl font-bold text-slate-900 dark:text-slate-50">${escapeHtml(n.v)}</div>
              <div class="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">${escapeHtml(n.r)}</div>
            </div>
          `
          )
          .join('')}
      </div>
    `)
  }

  if (ve('faltam')) {
    blocks.push(`
      <h2 id="faltam">O que falta: ${nativo.faltam} itens</h2>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6 my-5 font-sans">
        <div class="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] p-4">
          <h3 class="mt-0! mb-3! text-sm! font-semibold text-slate-700 dark:text-slate-300">Por fatia</h3>
          <ul class="list-none! p-0! m-0! divide-y divide-slate-100 dark:divide-slate-800/80">
            ${nativo.secoes
              .map(
                (s) => `
                <li class="flex items-center justify-between gap-3 py-2 text-sm font-sans!">
                  <span class="text-slate-700 dark:text-slate-300">${escapeHtml(s.titulo)}</span>
                  <span class="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">${s.total}</span>
                </li>
              `
              )
              .join('')}
          </ul>
        </div>
        <div class="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] p-4">
          <h3 class="mt-0! mb-3! text-sm! font-semibold text-slate-700 dark:text-slate-300">Como se resolve</h3>
          <ul class="list-none! p-0! m-0! divide-y divide-slate-100 dark:divide-slate-800/80">
            ${tipos
              .map(
                ([k, v]) => `
                <li class="flex items-center gap-3 py-2 text-sm font-sans!">
                  <span class="flex-1 text-slate-700 dark:text-slate-300">${escapeHtml(k)}</span>
                  <div class="w-24 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div class="h-full bg-blue-600 dark:bg-blue-400" style="width:${Math.round((v / maxTipo) * 100)}%"></div>
                  </div>
                  <span class="w-7 text-right font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">${v}</span>
                </li>
              `
              )
              .join('')}
          </ul>
        </div>
      </div>
    `)
  }

  if (ve('alvos')) {
    blocks.push(`
      <div class="table-wrap my-5">
        <table>
          <thead><tr><th>Placa</th><th>Shaders</th><th>Ampliação</th><th>Ray tracing</th><th>VRAM</th></tr></thead>
          <tbody>
            ${nativo.alvos
              .map(
                (a) => `
                <tr>
                  <td><strong>${escapeHtml(a.placa)}</strong></td>
                  <td>${escapeHtml(a.shaders)}</td>
                  <td>${escapeHtml(a.ampliacao)}</td>
                  <td>${escapeHtml(a.rt)}</td>
                  <td>${escapeHtml(a.vram)}</td>
                </tr>
              `
              )
              .join('')}
          </tbody>
        </table>
      </div>
      <p class="caption">O mapeamento do Ghidra é único para o executável; muda apenas o alvo de geração de shaders e os limites de hardware.</p>
    `)
  }

  if (ve('paginas')) {
    blocks.push(`
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 my-5 font-sans">
        ${paginas
          .map(
            (p) => `
            <a href="${escapeAttr(p.l)}" data-link="${escapeAttr(p.l)}" class="group flex flex-col gap-1.5 p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] hover:border-blue-600 dark:hover:border-blue-400 transition-colors no-underline!">
              <div class="flex items-center gap-2 text-blue-600 dark:text-blue-400">
                ${icon(p.ic, 'w-4 h-4')}
                <span class="font-display text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400">${escapeHtml(p.t)}</span>
              </div>
              <span class="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">${escapeHtml(p.d)}</span>
            </a>
          `
          )
          .join('')}
      </div>
    `)
  }

  return `<div class="my-4">${blocks.join('')}</div>`
}

export function renderPedidos() {
  const GRUPOS = [
    { tipo: 'divergente', titulo: 'Divergentes', desc: 'Resultados opostos na mesma placa — prioridade máxima para desempate.' },
    { tipo: 'confirmar-receita', titulo: 'Receitas com 1 relato', desc: 'Funcionou em uma máquina; falta repetir em outro hardware.' },
    { tipo: 'confirmar-placa', titulo: 'Placas com 1 relato', desc: 'O melhor resultado ainda depende de medição de uma única pessoa.' },
    { tipo: 'motor', titulo: 'Falta testar o GambiarraLauncher', desc: 'Placas medidas apenas com o motor de referência.' },
    { tipo: 'sem-relato', titulo: 'Sem medição enviada', desc: 'Placas com pasta aberta que aguardam o primeiro relatório.' },
    { tipo: 'antigo', titulo: 'Desatualizados', desc: 'Última medição registrada há mais de 90 dias.' },
    { tipo: 'ficha', titulo: 'Sem ficha técnica', desc: 'Falta entrada em dados/placas.json.' },
  ]

  const gruposComItens = GRUPOS.map((g) => ({
    ...g,
    itens: dados.pedidos.filter((p) => p.tipo === g.tipo),
  })).filter((g) => g.itens.length > 0)

  if (!gruposComItens.length) {
    return `<div class="callout tip my-6"><span class="callout-title">Em dia</span><p>Nenhum pedido de teste pendente no momento.</p></div>`
  }

  return `
    <div class="my-6 space-y-6 font-sans" data-pedidos-root>
      <div class="flex flex-wrap items-center gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-fit">
        <button type="button" data-pedido-filter="all" class="px-3 py-1.5 text-xs font-medium rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs whitespace-nowrap shrink-0 cursor-pointer">
          Todos (${dados.pedidos.length})
        </button>
        ${gruposComItens
          .map(
            (g) => `
            <button type="button" data-pedido-filter="${escapeAttr(g.tipo)}" class="px-3 py-1.5 text-xs font-medium rounded-md text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer">
              ${escapeHtml(g.titulo)} (${g.itens.length})
            </button>
          `
          )
          .join('')}
      </div>

      <div class="space-y-6">
        ${gruposComItens
          .map(
            (g) => `
            <section data-pedido-group="${escapeAttr(g.tipo)}">
              <div class="flex items-baseline justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-2">
                <h2 class="m-0! p-0! border-0! font-display text-lg font-bold">${escapeHtml(g.titulo)}</h2>
                <span class="font-mono-tabular text-xs font-semibold text-blue-600 dark:text-blue-400">${g.itens.length} ${g.itens.length === 1 ? 'item' : 'itens'}</span>
              </div>
              <p class="mt-2! mb-3! text-sm! font-sans! text-slate-600 dark:text-slate-400">${escapeHtml(g.desc)}</p>
              <div class="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden bg-white dark:bg-[#0d1320]">
                ${g.itens
                  .map(
                    (i) => `
                    <a href="${escapeAttr(i.link)}" data-link="${escapeAttr(i.link)}" class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors no-underline!">
                      <span class="text-sm font-medium text-slate-900 dark:text-slate-100">${escapeHtml(i.texto)}</span>
                      ${
                        i.placas.length
                          ? `<span class="font-mono-tabular text-xs text-slate-500 dark:text-slate-400 shrink-0">${escapeHtml(i.placas.join(', '))}</span>`
                          : ''
                      }
                    </a>
                  `
                  )
                  .join('')}
              </div>
            </section>
          `
          )
          .join('')}
      </div>
    </div>
  `
}

export function renderColaboradoresPage() {
  const total = colaboradores.length
  const comRelato = colaboradores.filter((p) => p.relatorios > 0).length

  return `
    <div class="doc-prose">
      <h1>Colaboradores</h1>
      <p>
        <strong>${total} pessoas</strong> estão listadas no projeto e <strong>${comRelato}</strong> já enviaram relatórios de medição.
        As sugestões abaixo combinam o que falta em cada placa com o catálogo em <code>dados/pessoas.json</code>.
      </p>
      <p>
        Quer entrar? Veja <a href="/colaborar/" data-link="/colaborar/">Como participar</a> e as <a href="/colaborar/regras" data-link="/colaborar/regras">Regras</a>.
      </p>

      <div class="my-5 flex flex-wrap items-center gap-3 font-sans" data-colab-controls>
        <input
          type="search"
          data-colab-search
          placeholder="Filtrar por colaborador ou placa (ex: rx-7600, juliemantrov)..."
          class="w-full sm:w-80 px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
        />
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 my-6 font-sans" data-colab-grid>
        ${colaboradores
          .map((p) => {
            const searchKey = [p.login, ...p.placas.map((c) => `${c.nome} ${c.slug}`)].join(' ').toLowerCase()
            const statusText = p.relatorios ? `${p.relatorios} relatório(s)` : p.pasta
            const statusCls = p.relatorios
              ? 'text-emerald-700 dark:text-emerald-400'
              : 'text-slate-500 dark:text-slate-400'

            return `
              <article data-colab-card="${escapeAttr(searchKey)}" class="flex flex-col gap-3 p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320]">
                <header class="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800/80">
                  <a href="${escapeAttr(p.url)}" target="_blank" rel="noopener noreferrer" class="font-display text-base font-bold text-slate-900 dark:text-slate-100 no-underline! hover:text-blue-600 dark:hover:text-blue-400">
                    @${escapeHtml(p.login)}
                  </a>
                  <span class="text-xs font-semibold font-mono-tabular ${statusCls}">${escapeHtml(statusText)}</span>
                </header>

                ${p.placas
                  .map(
                    (c) => `
                    <div class="rounded-md bg-slate-50 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800/70 p-3">
                      <div class="flex items-center justify-between gap-2">
                        <a href="/placas/${escapeAttr(c.slug)}" data-link="/placas/${escapeAttr(c.slug)}" class="text-sm font-semibold">${escapeHtml(c.nome)}</a>
                        ${c.ficha ? `<span class="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">${escapeHtml(c.ficha.faixa)}</span>` : ''}
                      </div>
                      ${
                        c.ficha
                          ? `<p class="mt-1! mb-0! text-xs! font-sans! text-slate-500 dark:text-slate-400">${escapeHtml(c.ficha.arquitetura)} · ${escapeHtml(c.ficha.vram)} · ${c.ficha.mesh ? 'com' : 'sem'} mesh shaders · onda ${escapeHtml(c.ficha.onda)}</p>`
                          : ''
                      }
                      ${
                        c.mesma.length
                          ? `<p class="mt-1.5! mb-0! text-xs! font-sans! text-slate-500 dark:text-slate-400">Mesma placa: ${escapeHtml(c.mesma.join(', '))}</p>`
                          : ''
                      }
                    </div>
                  `
                  )
                  .join('')}

                ${
                  p.ideias.length || p.placas.some((c) => c.auto.length) || p.geral.length
                    ? `<div class="mt-1">
                        <div class="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">O que pode contribuir</div>
                        <ul class="m-0! pl-4! space-y-1.5 text-sm">
                          ${p.ideias.map((t) => `<li class="font-sans! text-sm! leading-relaxed! text-slate-700 dark:text-slate-300">${escapeHtml(t)}</li>`).join('')}
                          ${p.placas
                            .flatMap((c) => c.auto)
                            .map((t) => `<li class="font-sans! text-sm! leading-relaxed! text-slate-500 dark:text-slate-400">${escapeHtml(t)}</li>`)
                            .join('')}
                          ${p.geral.map((t) => `<li class="font-sans! text-sm! leading-relaxed! text-slate-600 dark:text-slate-400">${escapeHtml(t)}</li>`).join('')}
                        </ul>
                      </div>`
                    : ''
                }
              </article>
            `
          })
          .join('')}
      </div>
    </div>
  `
}

export function renderPainelTracker() {
  return `<div class="my-6">${trackerHtml}</div>`
}

export function renderResolverExtras(studyGroup = 'all') {
  const filteredStudies = STUDY_CATALOG.filter(
    (s) => studyGroup === 'all' || s.group === studyGroup
  )

  return `
    <!-- Categoria abaixo de Como resolver: O que não dá certo -->
    <section class="mt-10 pt-8 border-t border-slate-200 dark:border-slate-800 font-sans" id="nao-da-certo">
      <div class="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] overflow-hidden">
        <div class="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-900/50">
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-950/30 flex items-center justify-center text-rose-600 dark:text-rose-400">
              ${icon('ban', 'w-4 h-4')}
            </div>
            <div>
              <h2 class="m-0! p-0! border-0! font-display text-base font-bold text-slate-900 dark:text-slate-50">O que não dá certo (já testado e descartado)</h2>
              <p class="m-0! text-xs! font-sans! text-slate-500 dark:text-slate-400">Caminhos testados e descartados nos relatórios para evitar retrabalho.</p>
            </div>
          </div>
          <a href="/funciona/nao-funciona" data-link="/funciona/nao-funciona" class="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 no-underline! hover:underline! whitespace-nowrap shrink-0">
            <span>Abrir página completa</span>
            ${icon('arrow-right', 'w-3.5 h-3.5')}
          </a>
        </div>

        <div class="divide-y divide-slate-200 dark:divide-slate-800">
          ${naoFunciona
            .map(
              (item) => `
              <div class="grid grid-cols-1 lg:grid-cols-[1.1fr_1.1fr_auto] items-start lg:items-center gap-3 px-5 py-3.5">
                <div class="flex items-start gap-2.5">
                  <span class="text-rose-600 dark:text-rose-400 mt-0.5">${icon('x-circle', 'w-4 h-4')}</span>
                  <span class="text-sm font-medium text-slate-900 dark:text-slate-100">${escapeHtml(item.tentado)}</span>
                </div>
                <div class="text-xs sm:text-sm text-slate-600 dark:text-slate-400 pl-6 lg:pl-0">
                  ${escapeHtml(item.resultado)}
                </div>
                <div class="pl-6 lg:pl-0 shrink-0">
                  ${
                    item.refLink && item.refLabel
                      ? `<a href="${escapeAttr(item.refLink)}" data-link="${escapeAttr(item.refLink)}" class="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 no-underline! hover:underline! whitespace-nowrap">
                          ${icon('book', 'w-3.5 h-3.5')}
                          <span>${escapeHtml(item.refLabel)}</span>
                        </a>`
                      : ''
                  }
                </div>
              </div>
            `
            )
            .join('')}
        </div>

        <!-- Subcategoria dentro desta seção: Todos os estudos com ícones -->
        <div class="border-t border-slate-200 dark:border-slate-800 p-5 sm:p-6 bg-slate-50/40 dark:bg-[#090d16]/50" id="todos-os-estudos">
          <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5">
            <div>
              <div class="inline-flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400">
                ${icon('book', 'w-4 h-4')}
                <span>Subcategoria · Acervo técnico</span>
              </div>
              <h3 class="mt-1! mb-0! font-display text-lg font-bold text-slate-900 dark:text-slate-50">
                Todos os estudos realizados
              </h3>
              <p class="mt-0.5! mb-0! text-xs! font-sans! text-slate-600 dark:text-slate-400">
                Caso tenha dúvida técnica sobre qualquer etapa, consulte o estudo correspondente abaixo.
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              ${[
                { id: 'all', label: `Todos (${STUDY_CATALOG.length})` },
                { id: 'emulacao', label: 'Emulação' },
                { id: 'rtx', label: 'Motor RTX' },
                { id: 'devkit', label: 'Devkit GDK' },
                { id: 'arquitetura', label: 'Arquitetura' },
                { id: 'analise', label: 'Análise' },
              ]
                .map(
                  (tab) => `
                  <button
                    type="button"
                    data-study-filter="${tab.id}"
                    class="px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      studyGroup === tab.id
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }"
                  >${tab.label}</button>
                `
                )
                .join('')}
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 anim-stagger">
            ${filteredStudies
              .map((study) => {
                const doc = studyDocs[study.link]
                const title = doc?.title || study.title
                return `
                  <a href="${escapeAttr(study.link)}" data-link="${escapeAttr(study.link)}" class="group flex items-start gap-3 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] hover:border-blue-600 dark:hover:border-blue-400 hover:-translate-y-0.5 transition-all duration-200 no-underline!">
                    <div class="w-8 h-8 rounded-md border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0 group-hover:scale-105 transition-transform duration-200">
                      ${icon(study.ic, 'w-4 h-4')}
                    </div>
                    <div class="min-w-0 flex-1">
                      <div class="text-[11px] font-medium text-slate-500 dark:text-slate-400">${escapeHtml(study.groupLabel)}</div>
                      <div class="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors leading-snug">
                        ${escapeHtml(title)}
                      </div>
                    </div>
                  </a>
                `
              })
              .join('')}
          </div>
        </div>
      </div>
    </section>
  `
}

export function renderProblemasExtras() {
  const categories = [
    {
      titulo: 'Shaders (mesh shaders e ondas de 64)',
      desc: 'Placas sem mesh shaders (R-003) ou de onda 32 que exigem atenção em compute shaders wave64.',
      link: '/problemas/shaders',
      gpus: getRelatedGpusForProblem('Shaders', dados.placas),
    },
    {
      titulo: 'Tela preta e crashes com medições registradas',
      desc: 'Placas que já possuem relatórios de execução para comparar o ponto de parada.',
      link: '/problemas/tela-preta',
      gpus: getRelatedGpusForProblem('Tela preta', dados.placas),
    },
  ]

  return `
    <section class="mt-10 pt-8 border-t border-slate-200 dark:border-slate-800 font-sans" id="problemas-por-placa">
      <h2 class="mt-0! pt-0! border-0! font-display text-xl font-bold text-slate-900 dark:text-slate-50">
        Placas relacionadas por tipo de problema
      </h2>
      <p class="mt-1! mb-5! text-sm! font-sans! text-slate-600 dark:text-slate-400">
        Selecione uma placa para ver o histórico de problemas e soluções aplicáveis àquela GPU e referências a placas equivalentes.
      </p>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${categories
          .map(
            (cat) => `
            <div class="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] p-5">
              <a href="${escapeAttr(cat.link)}" data-link="${escapeAttr(cat.link)}" class="font-display text-base font-bold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 no-underline!">
                ${escapeHtml(cat.titulo)}
              </a>
              <p class="mt-1! mb-3! text-xs! font-sans! text-slate-500 dark:text-slate-400">${escapeHtml(cat.desc)}</p>
              <div class="flex flex-wrap gap-2">
                ${cat.gpus
                  .map(
                    (g) => `
                    <a href="/placas/${escapeAttr(g.slug)}" data-link="/placas/${escapeAttr(g.slug)}" class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-200 hover:border-blue-600 dark:hover:border-blue-400 no-underline!">
                      ${icon('cpu', 'w-3.5 h-3.5 text-blue-600 dark:text-blue-400')}
                      <span>${escapeHtml(g.nome.replace('GeForce ', '').replace('Radeon ', ''))}</span>
                    </a>
                  `
                  )
                  .join('')}
              </div>
            </div>
          `
          )
          .join('')}
      </div>
    </section>
  `
}

export function renderTestesResultadosPage() {
  const ledger = buildResultsLedger(dados, naoFunciona)

  const renderRelRow = (r) => {
    const pObj = dados.placas.find((x) => x.slug === r.placa)
    const placaNome = pObj ? pObj.nome : r.placa
    const titleHtml = r.url?.startsWith('/')
      ? `<a href="${escapeAttr(r.url)}" data-link="${escapeAttr(r.url)}" class="font-semibold">${escapeHtml(r.titulo)}</a>`
      : r.url
      ? `<a href="${escapeAttr(r.url)}" target="_blank" rel="noopener noreferrer" class="font-semibold">${escapeHtml(r.titulo)}</a>`
      : `<span class="font-semibold">${escapeHtml(r.titulo)}</span>`

    return `
      <tr>
        <td class="data">${escapeHtml(r.data)}</td>
        <td><a href="/placas/${escapeAttr(r.placa)}" data-link="/placas/${escapeAttr(r.placa)}">${escapeHtml(placaNome)}</a></td>
        <td>${titleHtml}</td>
        <td>${escapeHtml(r.motor || '—')}</td>
        <td class="n">${r.fps_real != null ? fmtNum(r.fps_real) : '—'}</td>
        <td>${renderStatusBadge(r.statusKey)}</td>
      </tr>
    `
  }

  return `
    <div class="doc-prose" data-resultados-page>
      <div class="inline-flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 font-sans">
        ${icon('chart-no-axes-combined', 'w-4 h-4')}
        <span>Testes e validação · Central de resultados</span>
      </div>
      <h1 class="mt-2!">Resultados e validações</h1>
      <p class="text-slate-600 dark:text-slate-300 font-sans! text-base!">
        Consolidado de medições aprovadas, experimentais, reprovadas, investigações em aberto, comparativo entre placas e histórico completo do repositório.
      </p>

      <!-- Resumo quantitativo -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden my-6 font-sans">
        <div class="bg-white dark:bg-[#0d1320] p-4">
          <div class="text-xs text-slate-500 dark:text-slate-400">Aprovados / Experimentais</div>
          <div class="mt-1.5 font-mono-tabular text-2xl font-bold text-emerald-700 dark:text-emerald-400">${ledger.aprovados.length}</div>
        </div>
        <div class="bg-white dark:bg-[#0d1320] p-4">
          <div class="text-xs text-slate-500 dark:text-slate-400">Reprovados</div>
          <div class="mt-1.5 font-mono-tabular text-2xl font-bold text-rose-700 dark:text-rose-400">${ledger.reprovados.length}</div>
        </div>
        <div class="bg-white dark:bg-[#0d1320] p-4">
          <div class="text-xs text-slate-500 dark:text-slate-400">Em investigação</div>
          <div class="mt-1.5 font-mono-tabular text-2xl font-bold text-blue-600 dark:text-blue-400">${ledger.emInvestigacao.length}</div>
        </div>
        <div class="bg-white dark:bg-[#0d1320] p-4">
          <div class="text-xs text-slate-500 dark:text-slate-400">Pedidos pendentes</div>
          <div class="mt-1.5 font-mono-tabular text-2xl font-bold text-slate-900 dark:text-slate-100">${ledger.pendentes.length}</div>
        </div>
      </div>

      <section id="aprovados" class="scroll-mt-20 mt-8">
        <h2 class="flex items-center gap-2">${icon('check-circle', 'w-5 h-5 text-emerald-600 dark:text-emerald-400')}<span>Aprovados e experimentais (${ledger.aprovados.length})</span></h2>
        ${
          ledger.aprovados.length
            ? `<div class="table-wrap">
                <table>
                  <thead><tr><th>Data</th><th>Placa</th><th>Relatório / Sessão</th><th>Motor</th><th class="n">FPS reais</th><th>Classificação</th></tr></thead>
                  <tbody>${ledger.aprovados.map(renderRelRow).join('')}</tbody>
                </table>
              </div>`
            : `<p class="text-sm text-slate-500 dark:text-slate-400">Nenhuma execução aprovada registrada ainda.</p>`
        }
      </section>

      <section id="reprovados" class="scroll-mt-20 mt-10">
        <h2 class="flex items-center gap-2">${icon('ban', 'w-5 h-5 text-rose-600 dark:text-rose-400')}<span>Reprovados e descartados (${ledger.reprovados.length + ledger.descartadosGerais.length})</span></h2>
        ${
          ledger.reprovados.length
            ? `<div class="table-wrap">
                <table>
                  <thead><tr><th>Data</th><th>Placa</th><th>Relatório</th><th>Motor</th><th class="n">FPS reais</th><th>Classificação</th></tr></thead>
                  <tbody>${ledger.reprovados.map(renderRelRow).join('')}</tbody>
                </table>
              </div>`
            : ''
        }
        <p class="text-sm text-slate-600 dark:text-slate-400 font-sans!">
          Veja também a lista completa de <a href="/funciona/nao-funciona" data-link="/funciona/nao-funciona">abordagens descartadas (${ledger.descartadosGerais.length})</a>.
        </p>
      </section>

      <section id="pendentes" class="scroll-mt-20 mt-10">
        <h2 class="flex items-center gap-2">${icon('test-tube', 'w-5 h-5 text-blue-600 dark:text-blue-400')}<span>Pendentes de teste (${ledger.pendentes.length})</span></h2>
        ${renderPedidos()}
      </section>

      <section id="comparativo" class="scroll-mt-20 mt-10">
        <h2 class="flex items-center gap-2">${icon('gpu', 'w-5 h-5 text-blue-600 dark:text-blue-400')}<span>Comparativo de GPUs</span></h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Placa</th><th>Arquitetura</th><th>Motor</th><th class="n">FPS reais</th><th class="n">Exibidos</th><th class="n">Relatos</th><th>Classificação</th></tr></thead>
            <tbody>
              ${ledger.placasComparativo
                .map(
                  (c) => `
                  <tr>
                    <td><a href="/placas/${escapeAttr(c.slug)}" data-link="/placas/${escapeAttr(c.slug)}" class="font-semibold">${escapeHtml(c.nome)}</a></td>
                    <td>${escapeHtml(c.arquitetura)}</td>
                    <td>${escapeHtml(c.motor)}</td>
                    <td class="n">${c.fpsReal != null ? fmtNum(c.fpsReal) : '—'}</td>
                    <td class="n">${c.fpsExibido != null ? fmtNum(c.fpsExibido) : '—'}</td>
                    <td class="n">${c.relatoriosCount}</td>
                    <td>${renderStatusBadge(c.statusKey)}</td>
                  </tr>
                `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </section>

      <section id="historico" class="scroll-mt-20 mt-10">
        <h2 class="flex items-center gap-2">${icon('history', 'w-5 h-5 text-slate-500 dark:text-slate-400')}<span>Histórico completo de execuções (${ledger.historico.length})</span></h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Data</th><th>Placa</th><th>Teste</th><th>Motor</th><th class="n">FPS reais</th><th>Classificação</th></tr></thead>
            <tbody>${ledger.historico.map(renderRelRow).join('')}</tbody>
          </table>
        </div>
      </section>
    </div>
  `
}

