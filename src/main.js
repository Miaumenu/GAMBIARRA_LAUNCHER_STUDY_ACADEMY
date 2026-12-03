import './style.css'
import studyDocs from 'virtual:study-docs'
import studyData from 'virtual:study-data'
import {
  TOP_NAV,
  getAncestorIdsForRoute,
  getSectionKey,
  resolveGpuSectionHash,
} from './data/navigation.js'
import { renderHomeView, renderHomeMeasurements } from './views/home.js'
import { renderDocWorkspace } from './views/docPage.js'
import { renderUnifiedSidebar } from './components/sidebar.js'
import { renderBlackScreenView, mountBlackScreenView } from './views/blackScreen.js'
import { createSearchModal } from './components/searchModal.js'
import { mountGpuBackgroundScene } from './components/gpuScene3d.js'
import { escapeAttr, escapeHtml, icon } from './lib/ui.js'

const appEl = document.getElementById('app')

const homeState = {
  vendor: 'all',
  sort: 'fps',
  studyGroup: 'all',
}

const expandedTreeIds = new Set()
let desktopSidebarCollapsed = false
try {
  desktopSidebarCollapsed = localStorage.getItem('gl-sidebar-collapsed') === '1'
} catch {}

let activeGpuScene = null
let activeBlackScreen = null

function destroyGpuScene() {
  if (activeGpuScene) {
    activeGpuScene.destroy()
    activeGpuScene = null
  }
}

function isDarkTheme() {
  return document.documentElement.classList.contains('dark')
}

function toggleTheme() {
  const nextDark = !isDarkTheme()
  document.documentElement.classList.toggle('dark', nextDark)
  try {
    localStorage.setItem('gl-theme', nextDark ? 'dark' : 'light')
  } catch {}
  if (activeGpuScene) {
    activeGpuScene.setTheme(nextDark)
    document.querySelectorAll('[data-theme-icon-btn]').forEach((btn) => {
      btn.innerHTML = nextDark ? icon('sun', 'w-4 h-4') : icon('moon', 'w-4 h-4')
    })
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      if (btn.hasAttribute('data-theme-icon-btn')) return
      btn.innerHTML = `${nextDark ? icon('sun', 'w-3.5 h-3.5') : icon('moon', 'w-3.5 h-3.5')}<span>${nextDark ? 'Claro' : 'Escuro'}</span>`
    })
  } else {
    render()
  }
}

function normalizePath(pathname) {
  if (!pathname || pathname === '/') return '/'
  if (pathname === '/tela-preta' || pathname === '/tela-preta/') return '/tela-preta/'
  if (pathname === '/testes' || pathname === '/testes/') return '/testes/'
  if (studyDocs[pathname]) return pathname
  if (studyDocs[pathname + '/']) return pathname + '/'
  const noSlash = pathname.replace(/\/$/, '')
  if (studyDocs[noSlash]) return noSlash
  return pathname
}

function seedAncestors(route, activeHash = '') {
  for (const id of getAncestorIdsForRoute(route, activeHash)) {
    expandedTreeIds.add(id)
  }
}

function renderHeader(currentRoute, isDark) {
  const activeSection = getSectionKey(currentRoute)
  const isHome = currentRoute === '/'

  return `
    <header class="sticky top-0 z-40 h-16 border-b border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#090d16]">
      <div class="max-w-[1600px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-6">
        <!-- Zone 1: Brand Wordmark + Mobile Sidebar Toggle (only on Docs pages) -->
        <div class="flex items-center gap-3 shrink-0">
          ${
            !isHome && currentRoute !== '/tela-preta/'
              ? `<button
                  type="button"
                  data-mobile-sidebar-open
                  aria-label="Abrir menu lateral"
                  class="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  ${icon('menu', 'w-4 h-4')}
                </button>`
              : ''
          }
          <a href="/" data-link="/" class="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0">
            GambiarraLauncher
          </a>
        </div>

        <!-- Zone 2: Minimal Docs Navigation -->
        <nav aria-label="Navegação de documentos" class="hidden sm:flex items-center gap-6">
          ${TOP_NAV.map((item) => {
            const isActive =
              item.section === 'inicio'
                ? isHome
                : item.section === 'pesquisa'
                ? !isHome && activeSection !== 'nativo' && activeSection !== 'telapreta'
                : activeSection === item.section
            return `
              <a
                href="${escapeAttr(item.link)}"
                data-link="${escapeAttr(item.link)}"
                class="text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  isActive
                    ? 'border-blue-600 dark:border-blue-400 text-slate-900 dark:text-slate-50'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }"
              >${escapeHtml(item.text)}</a>
            `
          }).join('')}
        </nav>

        <!-- Zone 3: Theme switcher + Search CTA -->
        <div class="flex items-center gap-2 shrink-0">
          <button
            type="button"
            data-theme-toggle
            data-theme-icon-btn
            aria-label="Alternar tema claro/escuro"
            class="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-50 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            ${isDark ? icon('sun', 'w-4 h-4') : icon('moon', 'w-4 h-4')}
          </button>

          <button
            type="button"
            id="open-search-btn"
            class="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            ${icon('search', 'w-3.5 h-3.5')}
            <span>Buscar</span>
          </button>
        </div>
      </div>
    </header>
  `
}

function renderFooter() {
  return `
    <footer class="border-t border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#090d16]">
      <div class="max-w-[1600px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
        <div>
          <span class="font-medium text-slate-700 dark:text-slate-300">GambiarraLauncher · Study Academy</span>
          <span class="hidden sm:inline"> — Estudos abertos de compatibilidade e porte nativo em PC.</span>
        </div>
        <div class="flex flex-wrap items-center gap-4">
          <a href="/pedidos" data-link="/pedidos" class="hover:text-slate-900 dark:hover:text-slate-100">Pedidos de teste</a>
          <a href="/testes/" data-link="/testes/" class="hover:text-slate-900 dark:hover:text-slate-100">Resultados</a>
          <a href="/colaborar/colaboradores" data-link="/colaborar/colaboradores" class="hover:text-slate-900 dark:hover:text-slate-100">Colaboradores</a>
          <a href="/hardware" data-link="/hardware" class="hover:text-slate-900 dark:hover:text-slate-100">Hardware</a>
          <a href="${escapeAttr(studyData.constantes.REPO)}" target="_blank" rel="noopener noreferrer" class="hover:text-slate-900 dark:hover:text-slate-100">GitHub</a>
        </div>
      </div>
    </footer>
  `
}

function updateDocumentTitle(route) {
  if (route === '/') {
    document.title = 'GambiarraLauncher — Study Academy'
    return
  }
  if (route === '/tela-preta/') {
    document.title = 'Tela preta · GambiarraLauncher'
    return
  }
  if (route === '/testes/') {
    document.title = 'Resultados e validações · GambiarraLauncher'
    return
  }
  if (route.startsWith('/placas/') && route !== '/placas/') {
    const slug = route.slice('/placas/'.length).replace(/\/$/, '')
    const p = studyData.dados.placas.find((x) => x.slug === slug)
    document.title = `${p ? p.nome : slug} · GambiarraLauncher`
    return
  }
  const doc = studyDocs[route]
  document.title = doc ? `${doc.title} · GambiarraLauncher` : 'GambiarraLauncher — Study Academy'
}

function renderCollapsedRail() {
  return `
    <div class="flex flex-col items-center py-3 gap-2 h-full">
      <button
        type="button"
        data-desktop-sidebar-toggle
        title="Expandir barra lateral"
        aria-label="Expandir barra lateral"
        class="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
      >
        ${icon('panel-left-open', 'w-4 h-4')}
      </button>
      <button
        type="button"
        data-sidebar-search
        title="Buscar na base (Ctrl+K)"
        aria-label="Abrir busca global"
        class="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
      >
        ${icon('search', 'w-4 h-4')}
      </button>
    </div>
  `
}

function refreshSidebarOnly(route, activeHash = window.location.hash || '') {
  const dark = isDarkTheme()
  const desktopAside = document.querySelector('#docs-desktop-sidebar')
  const mobileInner = document.querySelector('#mobile-sidebar-content')
  const gridContainer = document.querySelector('#docs-workspace-grid')

  if (gridContainer) {
    gridContainer.classList.toggle('lg:grid-cols-[296px_minmax(0,1fr)]', !desktopSidebarCollapsed)
    gridContainer.classList.toggle('lg:grid-cols-[48px_minmax(0,1fr)]', desktopSidebarCollapsed)
  }

  if (desktopAside) {
    const prevNavScroll = desktopAside.querySelector('nav')?.scrollTop || 0
    desktopAside.innerHTML = desktopSidebarCollapsed
      ? renderCollapsedRail()
      : renderUnifiedSidebar(route, dark, {
          expandedIds: expandedTreeIds,
          activeHash,
          isMobile: false,
        })
    const nextNav = desktopAside.querySelector('nav')
    if (nextNav) nextNav.scrollTop = prevNavScroll
  }

  if (mobileInner) {
    mobileInner.innerHTML = renderUnifiedSidebar(route, dark, {
      expandedIds: expandedTreeIds,
      activeHash,
      isMobile: true,
    })
  }
}

function openHashSectionIfNeeded(hashStr, route = normalizePath(window.location.pathname)) {
  if (!hashStr) return
  let id = hashStr.replace(/^#/, '')
  if (route.startsWith('/placas/') && route !== '/placas/') {
    id = resolveGpuSectionHash(hashStr)
  }
  const target = document.getElementById(id)
  if (!target) return
  const detailsEl = target.tagName === 'DETAILS' ? target : target.closest('details')
  if (detailsEl) detailsEl.open = true
  target.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function render(scrollHash = null) {
  destroyGpuScene()
  activeBlackScreen?.destroy()
  activeBlackScreen = null

  const rawPath = window.location.pathname
  const route = normalizePath(rawPath)
  const dark = isDarkTheme()
  const isHome = route === '/'
  const activeHash = scrollHash || window.location.hash || ''

  if (!isHome) {
    seedAncestors(route, activeHash)
  }

  if (isHome) {
    appEl.innerHTML = `
      <div class="min-h-screen flex flex-col bg-slate-50 dark:bg-[#080d18]">
        ${renderHeader(route, dark)}
        <main class="flex-1">
          ${renderHomeView(homeState)}
        </main>
        ${renderFooter()}
      </div>
    `
  } else if (route === '/tela-preta/') {
    appEl.innerHTML = `
      <div class="min-h-screen flex flex-col bg-slate-50 dark:bg-[#080d18]">
        ${renderHeader(route, dark)}
        <main class="flex-1">${renderBlackScreenView()}</main>
        ${renderFooter()}
      </div>
    `
    activeBlackScreen = mountBlackScreenView(appEl)
  } else {
    const workspaceHtml = renderDocWorkspace(route, {
      studyGroup: homeState.studyGroup,
      activeHash,
    })
    const desktopSidebarContent = desktopSidebarCollapsed
      ? renderCollapsedRail()
      : renderUnifiedSidebar(route, dark, {
          expandedIds: expandedTreeIds,
          activeHash,
          isMobile: false,
        })
    const mobileSidebarContent = renderUnifiedSidebar(route, dark, {
      expandedIds: expandedTreeIds,
      activeHash,
      isMobile: true,
    })

    appEl.innerHTML = `
      <div class="min-h-screen flex flex-col bg-slate-50 dark:bg-[#080d18]">
        ${renderHeader(route, dark)}

        <div id="docs-workspace-grid" class="flex-1 max-w-[1600px] w-full mx-auto grid grid-cols-1 ${
          desktopSidebarCollapsed ? 'lg:grid-cols-[48px_minmax(0,1fr)]' : 'lg:grid-cols-[296px_minmax(0,1fr)]'
        }">
          <aside id="docs-desktop-sidebar" class="hidden lg:flex flex-col border-r border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#090d16] lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:overflow-hidden">
            ${desktopSidebarContent}
          </aside>

          <div class="min-w-0 flex flex-col justify-between">
            <div class="flex-1">${workspaceHtml}</div>
            ${renderFooter()}
          </div>
        </div>

        <div id="mobile-sidebar-drawer" class="fixed inset-0 z-50 hidden lg:hidden" role="dialog" aria-modal="true">
          <div data-mobile-sidebar-close class="absolute inset-0 bg-black/60"></div>
          <div class="relative w-76 max-w-[88vw] h-full bg-white dark:bg-[#0b101b] border-r border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
            <div class="shrink-0 flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800">
              <span class="font-display font-bold text-sm text-slate-900 dark:text-slate-50">GambiarraLauncher</span>
              <button type="button" data-mobile-sidebar-close class="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer" aria-label="Fechar menu">
                ${icon('x', 'w-4 h-4')}
              </button>
            </div>
            <div id="mobile-sidebar-content" class="flex-1 min-h-0 flex flex-col overflow-hidden">${mobileSidebarContent}</div>
          </div>
        </div>
      </div>
    `
  }

  updateDocumentTitle(route)

  if (isHome) {
    const bgContainer = document.getElementById('gpu-3d-bg')
    if (bgContainer) {
      activeGpuScene = mountGpuBackgroundScene(bgContainer, { dark })
    }
  }

  if (scrollHash) {
    openHashSectionIfNeeded(scrollHash, route)
  }
}

function updateHomeMeasurementsOnly() {
  const sec = document.getElementById('medicoes-e-resultados')
  if (sec) {
    sec.innerHTML = renderHomeMeasurements(homeState)
  } else {
    render()
  }
}

function navigate(urlStr) {
  if (!urlStr) return
  if (/^(https?:|mailto:)/.test(urlStr)) {
    window.open(urlStr, '_blank', 'noopener noreferrer')
    return
  }

  const u = new URL(urlStr, window.location.origin)
  const currentPath = normalizePath(window.location.pathname)
  const nextPath = normalizePath(u.pathname)
  const nextFull = nextPath + u.hash

  if (nextPath !== '/') {
    seedAncestors(nextPath, u.hash)
  }

  const samePageHashChange = currentPath === nextPath && u.hash
  if (window.location.pathname + window.location.hash !== nextFull) {
    window.history.pushState({}, '', nextFull)
  }

  if (samePageHashChange) {
    document.getElementById('mobile-sidebar-drawer')?.classList.add('hidden')
    refreshSidebarOnly(nextPath, u.hash)
    openHashSectionIfNeeded(u.hash, nextPath)
    return
  }

  render(u.hash || null)
  if (!u.hash) {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
}

const searchModal = createSearchModal(navigate)

document.addEventListener('click', (e) => {
  const searchBtn = e.target.closest('#open-search-btn, [data-sidebar-search]')
  if (searchBtn) {
    e.preventDefault()
    document.getElementById('mobile-sidebar-drawer')?.classList.add('hidden')
    searchModal.open()
    return
  }

  const themeBtn = e.target.closest('[data-theme-toggle]')
  if (themeBtn) {
    e.preventDefault()
    toggleTheme()
    return
  }

  const mobileSideOpen = e.target.closest('[data-mobile-sidebar-open]')
  if (mobileSideOpen) {
    document.getElementById('mobile-sidebar-drawer')?.classList.remove('hidden')
    return
  }

  const mobileSideClose = e.target.closest('[data-mobile-sidebar-close]')
  if (mobileSideClose) {
    document.getElementById('mobile-sidebar-drawer')?.classList.add('hidden')
    return
  }

  const desktopSideToggle = e.target.closest('[data-desktop-sidebar-toggle]')
  if (desktopSideToggle) {
    e.preventDefault()
    desktopSidebarCollapsed = !desktopSidebarCollapsed
    try {
      localStorage.setItem('gl-sidebar-collapsed', desktopSidebarCollapsed ? '1' : '0')
    } catch {}
    refreshSidebarOnly(normalizePath(window.location.pathname), window.location.hash || '')
    return
  }

  const treeToggleBtn = e.target.closest('[data-tree-toggle]')
  if (treeToggleBtn) {
    e.preventDefault()
    const nodeId = treeToggleBtn.getAttribute('data-tree-toggle')
    if (expandedTreeIds.has(nodeId)) {
      expandedTreeIds.delete(nodeId)
    } else {
      expandedTreeIds.add(nodeId)
    }
    refreshSidebarOnly(normalizePath(window.location.pathname), window.location.hash || '')
    return
  }

  const vendorBtn = e.target.closest('[data-vendor-filter]')
  if (vendorBtn) {
    homeState.vendor = vendorBtn.getAttribute('data-vendor-filter')
    updateHomeMeasurementsOnly()
    return
  }

  const studyBtn = e.target.closest('[data-study-filter]')
  if (studyBtn) {
    homeState.studyGroup = studyBtn.getAttribute('data-study-filter')
    render()
    return
  }

  const pedidoBtn = e.target.closest('[data-pedido-filter]')
  if (pedidoBtn) {
    const val = pedidoBtn.getAttribute('data-pedido-filter')
    const root = pedidoBtn.closest('[data-pedidos-root]')
    if (root) {
      root.querySelectorAll('[data-pedido-filter]').forEach((b) => {
        const active = b === pedidoBtn
        b.classList.toggle('bg-white', active)
        b.classList.toggle('dark:bg-slate-800', active)
        b.classList.toggle('text-slate-900', active)
        b.classList.toggle('dark:text-slate-100', active)
        b.classList.toggle('shadow-xs', active)
        b.classList.toggle('text-slate-600', !active)
        b.classList.toggle('dark:text-slate-400', !active)
      })
      root.querySelectorAll('[data-pedido-group]').forEach((sec) => {
        const show = val === 'all' || sec.getAttribute('data-pedido-group') === val
        sec.classList.toggle('hidden', !show)
      })
    }
    return
  }

  const expandAllBtn = e.target.closest('[data-gpu-expand-all]')
  if (expandAllBtn) {
    document.querySelectorAll('details[data-gpu-accordion]').forEach((d) => {
      d.open = true
    })
    return
  }

  const collapseAllBtn = e.target.closest('[data-gpu-collapse-all]')
  if (collapseAllBtn) {
    document.querySelectorAll('details[data-gpu-accordion]').forEach((d) => {
      d.open = false
    })
    return
  }

  const tocAnchor = e.target.closest('a[href^="#"]:not([data-link])')
  if (tocAnchor) {
    const hash = tocAnchor.getAttribute('href')
    if (hash && hash.length > 1) {
      e.preventDefault()
      const currentPath = normalizePath(window.location.pathname)
      window.history.replaceState({}, '', `${window.location.pathname}${hash}`)
      openHashSectionIfNeeded(hash, currentPath)
      refreshSidebarOnly(currentPath, hash)
    }
    return
  }

  const linkEl = e.target.closest('a[data-link]')
  if (linkEl && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
    e.preventDefault()
    navigate(linkEl.getAttribute('data-link'))
  }
})

document.addEventListener('change', (e) => {
  const sortEl = e.target.closest('[data-gpu-sort]')
  if (sortEl) {
    homeState.sort = sortEl.value
    updateHomeMeasurementsOnly()
  }
})

document.addEventListener('input', (e) => {
  const colabInput = e.target.closest('[data-colab-search]')
  if (colabInput) {
    const q = colabInput.value.trim().toLowerCase()
    document.querySelectorAll('[data-colab-card]').forEach((card) => {
      const hay = card.getAttribute('data-colab-card') || ''
      card.classList.toggle('hidden', q !== '' && !hay.includes(q))
    })
  }
})

const initialPath = normalizePath(window.location.pathname)
if (initialPath !== '/') {
  seedAncestors(initialPath, window.location.hash || '')
}

window.addEventListener('popstate', () => {
  const p = normalizePath(window.location.pathname)
  if (p !== '/') {
    seedAncestors(p, window.location.hash || '')
  }
  render(window.location.hash || null)
})

render(window.location.hash || null)
