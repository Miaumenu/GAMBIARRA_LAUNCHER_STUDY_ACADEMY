import studyData from 'virtual:study-data'
import studyDocs from 'virtual:study-docs'
import { GPU_STANDARD_SECTIONS, getBreadcrumbTrail } from '../data/navigation.js'
import { escapeAttr, escapeHtml, fmtNum, icon } from '../lib/ui.js'

function cleanText(raw) {
  return String(raw || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#*`_\[\]()|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function buildSnippet(text, query) {
  if (!text || !query) return ''
  const lower = text.toLowerCase()
  const idx = lower.indexOf(query)
  if (idx === -1) return ''
  const start = Math.max(0, idx - 45)
  const end = Math.min(text.length, idx + query.length + 75)
  const prefix = start > 0 ? '…' : ''
  const suffix = end < text.length ? '…' : ''
  return `${prefix}${text.slice(start, end).trim()}${suffix}`
}

const SEARCH_ITEMS = (() => {
  const items = []

  // Central de resultados
  items.push({
    kind: 'Resultados',
    title: 'Central de resultados e validações',
    category: 'Testes e validação › Resultados',
    subtitle: 'Aprovados, reprovados, pendentes, comparativo de GPUs e histórico completo',
    bodyText: 'resultados aprovados reprovados pendentes comparativo historico testes validacao',
    link: '/testes/',
  })

  // GPUs + 7 seções padronizadas por GPU
  for (const p of studyData.dados.placas) {
    const vendorLabel = p.plataforma.toUpperCase()
    const baseSub = `${vendorLabel} · ${p.ficha ? `${p.ficha.arquitetura} · ${p.ficha.vram}` : 'Sem ficha'}${p.melhor ? ` · ${fmtNum(p.melhor.fps_real)} fps` : ''}`
    items.push({
      kind: 'Placa',
      title: p.nome,
      category: `Base de conhecimento › Hardware › ${vendorLabel}`,
      subtitle: baseSub,
      bodyText: `${p.nome} ${p.slug} ${p.plataforma} ${p.ficha?.arquitetura || ''} ${p.ficha?.vram || ''} ${(p.motores || []).join(' ')}`,
      link: `/placas/${p.slug}`,
    })

    for (const sec of GPU_STANDARD_SECTIONS) {
      items.push({
        kind: 'Seção GPU',
        title: `${p.nome} · ${sec.label}`,
        category: `Hardware › ${vendorLabel} › ${p.nome}`,
        subtitle: `Seção ${sec.label} da página da GPU`,
        bodyText: `${p.nome} ${p.slug} ${sec.label} ${p.ficha?.arquitetura || ''}`,
        link: `/placas/${p.slug}${sec.hash}`,
      })
    }
  }

  // Receitas (Soluções comprovadas)
  for (const rc of studyData.dados.receitas) {
    items.push({
      kind: 'Solução',
      title: `${rc.id} · ${rc.titulo}`,
      category: 'Base de conhecimento › Soluções comprovadas',
      subtitle: rc.nota,
      bodyText: `${rc.id} ${rc.titulo} ${rc.nota}`,
      link: rc.link,
    })
  }

  // Problemas estruturados
  for (const pr of studyData.problemas?.outros || []) {
    items.push({
      kind: 'Problema',
      title: pr.sintoma,
      category: 'Base de conhecimento › Problemas',
      subtitle: `${pr.sinal} — ${pr.causa}`,
      bodyText: `${pr.sintoma} ${pr.sinal} ${pr.causa} ${pr.acao}`,
      link: pr.refLink || '/problemas/#outros-problemas',
    })
  }

  // Abordagens reprovadas / descartadas
  for (const nf of studyData.naoFunciona || []) {
    items.push({
      kind: 'Reprovado',
      title: nf.tentado,
      category: 'Base de conhecimento › Soluções reprovadas',
      subtitle: nf.resultado,
      bodyText: `${nf.tentado} ${nf.resultado}`,
      link: nf.refLink || '/funciona/nao-funciona',
    })
  }

  // Todos os documentos Markdown (sem truncamento)
  for (const doc of Object.values(studyDocs)) {
    if (doc.route === '/') continue
    const plain = cleanText(doc.body)
    const crumbs = getBreadcrumbTrail(doc.route, '', doc.title)
    const category = crumbs
      .slice(1, -1)
      .map((c) => c.label)
      .join(' › ') || 'Documentação'

    const kind = doc.route.startsWith('/nativo')
      ? 'Native'
      : doc.route.startsWith('/problemas')
      ? 'Problema'
      : doc.route.startsWith('/funciona') || doc.route.startsWith('/resolver')
      ? 'Solução'
      : doc.route.startsWith('/devkit')
      ? 'Xbox GDK'
      : doc.route.startsWith('/arquitetura')
      ? 'Arquitetura'
      : doc.route.startsWith('/colaborar') || doc.route.startsWith('/comunidade')
      ? 'Comunidade'
      : 'Estudo'

    items.push({
      kind,
      title: doc.title,
      category,
      subtitle: doc.description || doc.route,
      bodyText: plain,
      link: doc.route,
    })
  }

  return items.map((it) => ({
    ...it,
    titleLower: it.title.toLowerCase(),
    haystack: `${it.title} ${it.category} ${it.subtitle} ${it.link} ${it.bodyText}`.toLowerCase(),
  }))
})()

export function createSearchModal(onNavigate) {
  const overlay = document.createElement('div')
  overlay.id = 'search-modal'
  overlay.className = 'fixed inset-0 z-50 hidden items-start justify-center pt-[10vh] px-4'
  overlay.setAttribute('role', 'dialog')
  overlay.setAttribute('aria-modal', 'true')
  overlay.setAttribute('aria-label', 'Buscar na documentação')

  overlay.innerHTML = `
    <div data-search-close class="fixed inset-0 bg-slate-950/65 backdrop-blur-xs"></div>
    <div class="relative w-full max-w-2xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] shadow-2xl overflow-hidden anim-enter">
      <div class="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
        <span class="text-slate-400">${icon('search', 'w-4 h-4')}</span>
        <input
          type="search"
          data-search-input
          placeholder="Buscar placas, problemas, soluções (R-003), Projeto Native, D3D12.X ou estudos..."
          class="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
        />
        <button type="button" data-search-close class="px-2 py-1 rounded text-xs font-mono-tabular text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 border border-slate-200 dark:border-slate-700 cursor-pointer">
          Esc
        </button>
      </div>
      <div data-search-results class="max-h-[60vh] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80"></div>
    </div>
  `

  document.body.appendChild(overlay)

  const input = overlay.querySelector('[data-search-input]')
  const resultsEl = overlay.querySelector('[data-search-results]')
  let activeIdx = 0
  let currentMatches = []

  function renderResults(query) {
    const q = query.trim().toLowerCase()
    if (!q) {
      currentMatches = SEARCH_ITEMS.slice(0, 10).map((it) => ({ ...it, snippet: '' }))
    } else {
      const terms = q.split(/\s+/).filter(Boolean)
      const matched = []
      for (const it of SEARCH_ITEMS) {
        if (!terms.every((t) => it.haystack.includes(t))) continue
        let score = 0
        if (it.titleLower === q) score += 100
        else if (it.titleLower.includes(q)) score += 40
        else if (terms.every((t) => it.titleLower.includes(t))) score += 25
        if (it.kind === 'Placa') score += 8
        const snippet = !it.titleLower.includes(q) ? buildSnippet(it.bodyText, terms[0]) : ''
        matched.push({ ...it, score, snippet })
      }
      matched.sort((a, b) => b.score - a.score)
      currentMatches = matched.slice(0, 16)
    }

    activeIdx = 0

    if (!currentMatches.length) {
      resultsEl.innerHTML = `
        <div class="py-10 px-4 text-center text-sm text-slate-500 dark:text-slate-400">
          Nenhum resultado encontrado para "${escapeHtml(query)}".
        </div>
      `
      return
    }

    resultsEl.innerHTML = currentMatches
      .map(
        (m, idx) => `
        <a
          href="${escapeAttr(m.link)}"
          data-search-idx="${idx}"
          class="flex items-start justify-between gap-4 px-4 py-3 text-left transition-colors ${
            idx === activeIdx
              ? 'bg-blue-50 dark:bg-blue-950/40'
              : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
          }"
        >
          <div class="min-w-0 flex-1">
            <div class="text-[11px] font-medium text-blue-600 dark:text-blue-400 truncate">${escapeHtml(m.category)}</div>
            <div class="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">${escapeHtml(m.title)}</div>
            <div class="text-xs text-slate-500 dark:text-slate-400 truncate">${escapeHtml(m.snippet || m.subtitle)}</div>
          </div>
          <span class="mt-0.5 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400 shrink-0">${escapeHtml(m.kind)}</span>
        </a>
      `
      )
      .join('')
  }

  function open() {
    overlay.classList.remove('hidden')
    overlay.classList.add('flex')
    input.value = ''
    renderResults('')
    requestAnimationFrame(() => input.focus())
  }

  function close() {
    overlay.classList.add('hidden')
    overlay.classList.remove('flex')
  }

  overlay.addEventListener('click', (e) => {
    if (e.target.closest('[data-search-close]')) {
      close()
      return
    }
    const item = e.target.closest('[data-search-idx]')
    if (item) {
      e.preventDefault()
      const href = item.getAttribute('href')
      close()
      onNavigate(href)
    }
  })

  input.addEventListener('input', () => renderResults(input.value))

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      close()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (currentMatches.length) {
        activeIdx = (activeIdx + 1) % currentMatches.length
        highlightActive()
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (currentMatches.length) {
        activeIdx = (activeIdx - 1 + currentMatches.length) % currentMatches.length
        highlightActive()
      }
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const hit = currentMatches[activeIdx]
      if (hit) {
        close()
        onNavigate(hit.link)
      }
    }
  })

  function highlightActive() {
    const links = resultsEl.querySelectorAll('[data-search-idx]')
    links.forEach((el, idx) => {
      el.classList.toggle('bg-blue-50', idx === activeIdx)
      el.classList.toggle('dark:bg-blue-950/40', idx === activeIdx)
    })
    links[activeIdx]?.scrollIntoView({ block: 'nearest' })
  }

  window.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      if (overlay.classList.contains('hidden')) open()
      else close()
    }
  })

  return { open, close }
}
