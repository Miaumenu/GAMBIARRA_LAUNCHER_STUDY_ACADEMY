import {
  SIDEBAR_FOOTER_TREE,
  SIDEBAR_TREE,
  getActiveTreePath,
  resolveGpuSectionHash,
} from '../data/navigation.js'
import { escapeAttr, escapeHtml, fmtNum, icon } from '../lib/ui.js'

function isLinkActive(link, route, activeHash) {
  if (!link) return false
  if (route.startsWith('/placas/') && route !== '/placas/') {
    const resolvedHash = `#${resolveGpuSectionHash(activeHash)}`
    if (link === `${route}${resolvedHash}`) return true
    if (link === route && !activeHash) return true
    return false
  }
  if (link.includes('#')) {
    return link === `${route}${activeHash}`
  }
  return link === route
}

function renderTreeNode(node, { route, activeHash, expandedIds, activePathIds, depth = 0 }) {
  const hasChildren = Boolean(node.children && node.children.length > 0)
  const isExpanded = expandedIds.has(node.id)
  const isInActivePath = activePathIds.has(node.id)
  const isSelfActive = isLinkActive(node.link, route, activeHash)

  if (!hasChildren) {
    const itemIcon = node.ic
      ? `<span class="${isSelfActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'}">${icon(node.ic, 'w-4 h-4')}</span>`
      : ''

    return `
      <li>
        <a
          href="${escapeAttr(node.link)}"
          data-link="${escapeAttr(node.link)}"
          class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-[13px] transition-colors ${
            isSelfActive
              ? 'bg-blue-50 dark:bg-blue-950/55 text-blue-700 dark:text-blue-300 font-semibold'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-50 hover:bg-slate-100/80 dark:hover:bg-slate-800/50'
          }"
        >
          <span class="inline-flex items-center gap-2 min-w-0">
            ${itemIcon}
            <span class="truncate">${escapeHtml(node.label)}</span>
          </span>
        </a>
      </li>
    `
  }

  // Top-level section header (depth 0)
  if (depth === 0) {
    const labelContent = `
      <span class="inline-flex items-center gap-2 min-w-0">
        ${node.ic ? `<span class="${isInActivePath ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'}">${icon(node.ic, 'w-4 h-4')}</span>` : ''}
        <span class="truncate">${escapeHtml(node.label)}</span>
      </span>
    `

    return `
      <li data-tree-node="${escapeAttr(node.id)}">
        <div class="flex items-center gap-1">
          ${
            node.link
              ? `<a
                  href="${escapeAttr(node.link)}"
                  data-link="${escapeAttr(node.link)}"
                  class="flex-1 min-w-0 flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider transition-colors ${
                    isInActivePath
                      ? 'text-blue-700 dark:text-blue-400'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/70 dark:hover:bg-slate-800/40'
                  }"
                >${labelContent}</a>
                <button
                  type="button"
                  data-tree-toggle="${escapeAttr(node.id)}"
                  aria-expanded="${isExpanded ? 'true' : 'false'}"
                  aria-label="Expandir ou recolher ${escapeAttr(node.label)}"
                  class="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors cursor-pointer shrink-0"
                >
                  <span class="block transition-transform duration-150 ${isExpanded ? 'rotate-180' : ''}">
                    ${icon('chevron-down', 'w-3.5 h-3.5')}
                  </span>
                </button>`
              : `<button
                  type="button"
                  data-tree-toggle="${escapeAttr(node.id)}"
                  aria-expanded="${isExpanded ? 'true' : 'false'}"
                  class="flex-1 min-w-0 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer text-left ${
                    isInActivePath
                      ? 'text-blue-700 dark:text-blue-400'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/70 dark:hover:bg-slate-800/40'
                  }"
                >
                  ${labelContent}
                  <span class="text-slate-400 transition-transform duration-150 shrink-0 ${isExpanded ? 'rotate-180' : ''}">
                    ${icon('chevron-down', 'w-3.5 h-3.5')}
                  </span>
                </button>`
          }
        </div>
        ${
          isExpanded
            ? `<ul class="mt-1 mb-2 ml-3.5 pl-2.5 border-l border-slate-200 dark:border-slate-800/80 space-y-0.5">
                ${node.children
                  .map((child) =>
                    renderTreeNode(child, { route, activeHash, expandedIds, activePathIds, depth: depth + 1 })
                  )
                  .join('')}
              </ul>`
            : ''
        }
      </li>
    `
  }

  // GPU node (clickable GPU name + independent expand toggle)
  if (node.isGpu) {
    const isCurrentGpu = route === node.link
    return `
      <li data-tree-node="${escapeAttr(node.id)}" data-gpu-sidebar-item="${escapeAttr(node.slug)}">
        <div class="flex items-center gap-1">
          <a
            href="${escapeAttr(node.link)}"
            data-link="${escapeAttr(node.link)}"
            class="flex-1 min-w-0 flex items-center justify-between gap-2 px-2 py-1.5 rounded-md text-[13px] transition-colors ${
              isCurrentGpu
                ? 'bg-blue-50 dark:bg-blue-950/55 text-blue-700 dark:text-blue-300 font-semibold'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-50 hover:bg-slate-100/80 dark:hover:bg-slate-800/50'
            }"
          >
            <span class="truncate">${escapeHtml(node.label)}</span>
            ${
              node.fps != null
                ? `<span class="font-mono-tabular text-[11px] text-slate-400 dark:text-slate-500 shrink-0">${fmtNum(node.fps)}</span>`
                : ''
            }
          </a>
          <button
            type="button"
            data-tree-toggle="${escapeAttr(node.id)}"
            aria-expanded="${isExpanded ? 'true' : 'false'}"
            aria-label="Expandir seções de ${escapeAttr(node.label)}"
            class="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors cursor-pointer shrink-0"
          >
            <span class="block transition-transform duration-150 ${isExpanded ? 'rotate-180' : ''}">
              ${icon('chevron-down', 'w-3.5 h-3.5')}
            </span>
          </button>
        </div>
        ${
          isExpanded
            ? `<ul class="mt-1 mb-1.5 ml-2 pl-2 border-l ${
                isCurrentGpu ? 'border-blue-300 dark:border-blue-800/80' : 'border-slate-200 dark:border-slate-800/80'
              } space-y-0.5">
                ${node.children
                  .map((child) =>
                    renderTreeNode(child, { route, activeHash, expandedIds, activePathIds, depth: depth + 1 })
                  )
                  .join('')}
              </ul>`
            : ''
        }
      </li>
    `
  }

  // Intermediate subcategory / vendor group
  const subTextClass = node.isVendorGroup
    ? 'text-[11px] font-bold uppercase tracking-wider'
    : 'text-[13px] font-medium'

  return `
    <li data-tree-node="${escapeAttr(node.id)}">
      <button
        type="button"
        data-tree-toggle="${escapeAttr(node.id)}"
        aria-expanded="${isExpanded ? 'true' : 'false'}"
        class="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-md ${subTextClass} transition-colors cursor-pointer text-left ${
          isInActivePath
            ? 'text-blue-700 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/25'
            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/80 dark:hover:bg-slate-800/50'
        }"
      >
        <span class="inline-flex items-center gap-2 min-w-0">
          ${node.ic ? `<span class="${isInActivePath ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'}">${icon(node.ic, 'w-4 h-4')}</span>` : ''}
          <span class="truncate">${escapeHtml(node.label)}</span>
        </span>
        <span class="text-slate-400 transition-transform duration-150 shrink-0 ${isExpanded ? 'rotate-180' : ''}">
          ${icon('chevron-down', 'w-3.5 h-3.5')}
        </span>
      </button>
      ${
        isExpanded
          ? `<ul class="mt-1 mb-1 ml-2.5 pl-2 border-l ${
              isInActivePath ? 'border-blue-200 dark:border-blue-900/70' : 'border-slate-200 dark:border-slate-800/80'
            } space-y-0.5">
              ${node.children
                .map((child) =>
                  renderTreeNode(child, { route, activeHash, expandedIds, activePathIds, depth: depth + 1 })
                )
                .join('')}
            </ul>`
          : ''
      }
    </li>
  `
}

export function renderUnifiedSidebar(
  route,
  isDark,
  { expandedIds = new Set(), activeHash = '', isMobile = false } = {}
) {
  const activePathIds = new Set(getActiveTreePath(route, activeHash).map((n) => n.id))
  const footerExpanded = expandedIds.has(SIDEBAR_FOOTER_TREE.id)
  const footerActive = activePathIds.has(SIDEBAR_FOOTER_TREE.id)

  return `
    <div class="flex flex-col h-full min-h-0">
      <!-- Top bar inside sidebar: Search + Desktop Collapse -->
      <div class="shrink-0 px-3 pt-3 pb-3 border-b border-slate-200 dark:border-slate-800/80 space-y-2.5">
        <div class="flex items-center justify-between gap-2">
          <span class="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-1">
            Documentação
          </span>
          ${
            !isMobile
              ? `<button
                  type="button"
                  data-desktop-sidebar-toggle
                  title="Recolher barra lateral"
                  aria-label="Recolher barra lateral"
                  class="hidden lg:inline-flex items-center justify-center p-1.5 rounded-md text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                >
                  ${icon('panel-left-close', 'w-4 h-4')}
                </button>`
              : ''
          }
        </div>

        <button
          type="button"
          data-sidebar-search
          aria-label="Abrir busca global (Ctrl+K)"
          class="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/70 text-xs text-slate-500 dark:text-slate-400 hover:border-blue-500/60 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
        >
          <span class="inline-flex items-center gap-2 min-w-0">
            ${icon('search', 'w-3.5 h-3.5 shrink-0')}
            <span class="truncate">Buscar na base...</span>
          </span>
          <kbd class="hidden sm:inline-block px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono-tabular text-[10px] text-slate-400 shrink-0">Ctrl K</kbd>
        </button>
      </div>

      <!-- Main Scrollable Multi-level Hierarchy -->
      <nav aria-label="Navegação lateral" class="flex-1 overflow-y-auto px-3 py-3">
        <ul class="space-y-1.5">
          ${SIDEBAR_TREE.map((node) =>
            renderTreeNode(node, { route, activeHash, expandedIds, activePathIds, depth: 0 })
          ).join('')}
        </ul>
      </nav>

      <!-- Anchored Independent Footer: Comunidade + Configurações / Tema -->
      <div class="shrink-0 border-t border-slate-200 dark:border-slate-800/80 px-3 py-2.5 bg-slate-50/50 dark:bg-[#090d16]">
        <div class="mb-2">
          <button
            type="button"
            data-tree-toggle="${escapeAttr(SIDEBAR_FOOTER_TREE.id)}"
            aria-expanded="${footerExpanded ? 'true' : 'false'}"
            class="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
              footerActive
                ? 'text-blue-700 dark:text-blue-400'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/80 dark:hover:bg-slate-800/50'
            }"
          >
            <span class="inline-flex items-center gap-2">
              <span class="${footerActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'}">${icon('users', 'w-4 h-4')}</span>
              <span>${escapeHtml(SIDEBAR_FOOTER_TREE.label)}</span>
            </span>
            <span class="text-slate-400 transition-transform duration-150 ${footerExpanded ? 'rotate-180' : ''}">
              ${icon('chevron-down', 'w-3.5 h-3.5')}
            </span>
          </button>

          ${
            footerExpanded
              ? `<ul class="mt-1 mb-1.5 ml-3.5 pl-2.5 border-l border-slate-200 dark:border-slate-800/80 space-y-0.5 max-h-44 overflow-y-auto">
                  ${SIDEBAR_FOOTER_TREE.children
                    .map((child) =>
                      renderTreeNode(child, { route, activeHash, expandedIds, activePathIds, depth: 1 })
                    )
                    .join('')}
                </ul>`
              : ''
          }
        </div>

        <div class="pt-2 border-t border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-2 px-1">
          <span class="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            ${icon('settings', 'w-3.5 h-3.5')}
            <span>Aparência</span>
          </span>
          <button
            type="button"
            data-theme-toggle
            class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            ${isDark ? icon('sun', 'w-3.5 h-3.5') : icon('moon', 'w-3.5 h-3.5')}
            <span>${isDark ? 'Claro' : 'Escuro'}</span>
          </button>
        </div>
      </div>
    </div>
  `
}
