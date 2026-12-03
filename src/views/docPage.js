import studyData from 'virtual:study-data'
import studyDocs from 'virtual:study-docs'
import {
  GPU_STANDARD_SECTIONS,
  STUDY_CATALOG,
  getBreadcrumbTrail,
  getPrevNext,
  getSectionKey,
  getSectionLabel,
} from '../data/navigation.js'
import { renderMarkdownDocument } from '../lib/markdown.js'
import { escapeAttr, escapeHtml, icon } from '../lib/ui.js'
import {
  renderSelo,
  renderEstadoReceita,
  renderReproducoes,
  renderListaPlacas,
  renderMatriz,
  renderPaginaPlaca,
  renderNativoPainel,
  renderPedidos,
  renderColaboradoresPage,
  renderPainelTracker,
  renderResolverExtras,
  renderProblemasExtras,
  renderTestesResultadosPage,
} from './widgets.js'

const { constantes } = studyData

export function renderDocWorkspace(route, { studyGroup = 'all', activeHash = '' } = {}) {
  const sectionKey = getSectionKey(route)
  const sectionLabel = getSectionLabel(sectionKey)

  let mainHtml = ''
  let headings = []
  let pageTitle = sectionLabel
  let relPath = null
  let showToc = true

  // Dynamic GPU route: /placas/:slug
  if (route.startsWith('/placas/') && route !== '/placas/') {
    const slug = route.slice('/placas/'.length).replace(/\/$/, '')
    mainHtml = renderPaginaPlaca(slug, { activeHash })
    const placaObj = studyData.dados.placas.find((x) => x.slug === slug)
    pageTitle = placaObj ? placaObj.nome : slug
    headings = GPU_STANDARD_SECTIONS.map((sec, idx) => ({
      id: sec.id,
      text: `3.${idx + 1} ${sec.label}`,
      depth: 2,
    }))
  } else if (route === '/testes/') {
    mainHtml = renderTestesResultadosPage()
    pageTitle = 'Resultados e validações'
    showToc = true
    headings = [
      { id: 'aprovados', text: 'Aprovados e experimentais', depth: 2 },
      { id: 'reprovados', text: 'Reprovados e descartados', depth: 2 },
      { id: 'pendentes', text: 'Pendentes de teste', depth: 2 },
      { id: 'comparativo', text: 'Comparativo de GPUs', depth: 2 },
      { id: 'historico', text: 'Histórico completo', depth: 2 },
    ]
  } else if (route === '/colaborar/colaboradores') {
    mainHtml = renderColaboradoresPage()
    pageTitle = 'Colaboradores'
    relPath = 'colaborar/colaboradores.md'
    showToc = false
  } else {
    const doc = studyDocs[route] || studyDocs[route + '/'] || studyDocs[route.replace(/\/$/, '')]
    if (!doc) {
      return `
        <div class="max-w-3xl mx-auto px-4 py-20 text-center">
          <p class="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">404</p>
          <h1 class="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-slate-50">Página não encontrada</h1>
          <p class="mt-3 text-slate-600 dark:text-slate-400">O endereço <code>${escapeHtml(route)}</code> não existe nesta versão da documentação.</p>
          <a href="/" data-link="/" class="inline-flex items-center gap-2 mt-6 px-4 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold">Voltar ao início</a>
        </div>
      `
    }

    pageTitle = doc.title
    relPath = doc.relPath
    showToc = doc.aside

    const rendered = renderMarkdownDocument(doc.body, doc.route, {
      selo: renderSelo,
      estadoReceita: renderEstadoReceita,
      reproducoes: renderReproducoes,
      nativoPainel: renderNativoPainel,
      listaPlacas: renderListaPlacas,
      matriz: renderMatriz,
      pedidos: renderPedidos,
      painelTracker: renderPainelTracker,
    })

    let extraHtml = ''
    if (doc.route === '/resolver/' || doc.route === '/funciona/') {
      extraHtml = renderResolverExtras(studyGroup)
    } else if (doc.route === '/problemas/') {
      extraHtml = renderProblemasExtras()
    } else if (doc.route === '/pesquisa/') {
      extraHtml = `
        <section class="mt-10 pt-8 border-t border-slate-200 dark:border-slate-800 font-sans">
          <h2 class="mt-0! pt-0! border-0! font-display text-xl font-bold text-slate-900 dark:text-slate-50">Índice completo de estudos</h2>
          <p class="mt-1! mb-5! text-sm! font-sans! text-slate-600 dark:text-slate-400">Todos os documentos técnicos organizados por frente de pesquisa.</p>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 anim-stagger">
            ${STUDY_CATALOG.map((st) => {
              const stDoc = studyDocs[st.link]
              return `
                <a href="${escapeAttr(st.link)}" data-link="${escapeAttr(st.link)}" class="group flex items-start gap-3 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] hover:border-blue-600 dark:hover:border-blue-400 hover:-translate-y-0.5 transition-all duration-200 no-underline!">
                  <div class="w-8 h-8 rounded-md border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                    ${icon(st.ic, 'w-4 h-4')}
                  </div>
                  <div class="min-w-0">
                    <div class="text-[11px] font-medium text-slate-500 dark:text-slate-400">${escapeHtml(st.groupLabel)}</div>
                    <div class="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 leading-snug">${escapeHtml(stDoc?.title || st.title)}</div>
                  </div>
                </a>
              `
            }).join('')}
          </div>
        </section>
      `
    }

    mainHtml = `<article class="doc-prose">${rendered.html}${extraHtml}</article>`
    headings = rendered.headings
  }

  const crumbs = getBreadcrumbTrail(route, activeHash, pageTitle)
  const { prev, next } = getPrevNext(route)

  return `
    <div class="px-4 sm:px-6 lg:px-10 py-6 lg:py-8">
      <div class="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_220px] gap-8">
        <!-- Main Content Viewport -->
        <main class="min-w-0 anim-enter">
          <!-- Hierarchical Breadcrumbs -->
          <div class="mb-6 pb-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <nav aria-label="Breadcrumb" class="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 min-w-0">
              ${crumbs
                .map((c, idx) => {
                  const isLast = idx === crumbs.length - 1
                  const sep = idx > 0 ? icon('chevron-right', 'w-3.5 h-3.5 text-slate-400 shrink-0') : ''
                  if (isLast) {
                    return `${sep}<span class="text-slate-900 dark:text-slate-100 font-medium truncate">${escapeHtml(c.label)}</span>`
                  }
                  if (c.link) {
                    return `${sep}<a href="${escapeAttr(c.link)}" data-link="${escapeAttr(c.link)}" class="hover:text-slate-900 dark:hover:text-slate-100 whitespace-nowrap transition-colors">${escapeHtml(c.label)}</a>`
                  }
                  return `${sep}<span class="whitespace-nowrap">${escapeHtml(c.label)}</span>`
                })
                .join('')}
            </nav>
          </div>

          ${mainHtml}

          <!-- Document Footer: Edit Link + Prev/Next -->
          <footer class="mt-14 pt-6 border-t border-slate-200 dark:border-slate-800 space-y-6">
            ${
              relPath
                ? `<div class="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <a
                      href="${escapeAttr(`${constantes.REPO}/edit/main/docs/${relPath}`)}"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="inline-flex items-center gap-1.5 hover:text-blue-600 dark:hover:text-blue-400"
                    >
                      <span>Sugerir mudança nesta página</span>
                      ${icon('external-link', 'w-3.5 h-3.5')}
                    </a>
                  </div>`
                : ''
            }

            ${
              prev || next
                ? `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    ${
                      prev
                        ? `<a href="${escapeAttr(prev.link)}" data-link="${escapeAttr(prev.link)}" class="group p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] hover:border-blue-600 dark:hover:border-blue-400 transition-colors">
                            <div class="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">${icon('arrow-left', 'w-3.5 h-3.5')} Anterior</div>
                            <div class="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400">${escapeHtml(prev.text)}</div>
                          </a>`
                        : '<div></div>'
                    }
                    ${
                      next
                        ? `<a href="${escapeAttr(next.link)}" data-link="${escapeAttr(next.link)}" class="group p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] hover:border-blue-600 dark:hover:border-blue-400 transition-colors text-right">
                            <div class="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1 justify-end">Próximo ${icon('arrow-right', 'w-3.5 h-3.5')}</div>
                            <div class="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400">${escapeHtml(next.text)}</div>
                          </a>`
                        : '<div></div>'
                    }
                  </div>`
                : ''
            }
          </footer>
        </main>

        <!-- Right Outline TOC -->
        ${
          showToc && headings.length > 1
            ? `<aside class="hidden xl:block">
                <div class="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pl-4 border-l border-slate-200 dark:border-slate-800/80">
                  <div class="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">Nesta página</div>
                  <ul class="space-y-1.5 text-xs">
                    ${headings
                      .slice(0, 28)
                      .map(
                        (h) => `
                        <li class="${h.depth === 3 ? 'pl-3' : ''}">
                          <a href="#${escapeAttr(h.id)}" class="block text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors leading-snug">
                            ${escapeHtml(h.text)}
                          </a>
                        </li>
                      `
                      )
                      .join('')}
                  </ul>
                </div>
              </aside>`
            : '<div class="hidden xl:block"></div>'
        }
      </div>
    </div>
  `
}
