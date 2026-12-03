import { marked, Marked } from 'marked'
import { escapeHtml, icon } from './ui.js'

const INLINE_ICON_MAP = {
  'tela-preta': 'monitor-off',
  monitor: 'monitor',
  camadas: 'layers',
  alerta: 'alert',
  ok: 'check-circle',
  nao: 'x-circle',
  livro: 'book',
  cpu: 'cpu',
  balanca: 'scale',
  cadeado: 'shield-alert',
  ferramenta: 'wrench',
  lista: 'checklist',
  escudo: 'shield',
  codigo: 'file-code',
  checklist: 'checklist',
  aperto: 'users',
  teste: 'microscope',
  pessoas: 'users',
  placa: 'cpu',
  arquivo: 'file',
  medidor: 'gauge',
  grafico: 'chart',
}

export function slugifyHeading(text) {
  let clean = text
    .replace(/<[^>]+>/g, '')
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[.:()[\],?!'"`´’‘“”]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  if (/^\d/.test(clean)) clean = '_' + clean
  return clean || 'sec'
}

function preprocessContainers(md) {
  // Convert VitePress ::: warning|tip|info Title ... ::: blocks into clean HTML callouts
  return md.replace(
    /^:::\s*(warning|tip|info|danger|details)(?:[ \t]+([^\n]*))?\r?\n([\s\S]*?)^:::\s*$/gm,
    (_m, type, title, inner) => {
      const label = (title || type).trim()
      const kind = type === 'danger' ? 'warning' : type
      const parsedInner = marked.parse(inner.trim())
      return `<div class="callout ${escapeHtml(kind)}"><span class="callout-title">${escapeHtml(label)}</span>${parsedInner}</div>\n`
    }
  )
}

function preprocessDirectives(md, renderers) {
  let out = md

  out = out.replace(/<Selo\b([^>]*)\/>/gi, (_m, attrs) => {
    const nivel = (attrs.match(/nivel="([^"]*)"/) || [])[1] || ''
    const antigo = /\bantigo\b/.test(attrs)
    return renderers.selo(nivel, antigo)
  })

  out = out.replace(/<EstadoReceita\b([^>]*)\/>/gi, (_m, attrs) => {
    const id = (attrs.match(/id="([^"]*)"/) || [])[1] || ''
    return renderers.estadoReceita(id)
  })

  out = out.replace(/<Reproducoes\b([^>]*)\/>/gi, (_m, attrs) => {
    const id = (attrs.match(/id="([^"]*)"/) || [])[1] || ''
    return renderers.reproducoes(id)
  })

  out = out.replace(/<NativoPainel\b([^>]*)\/>/gi, (_m, attrs) => {
    const secao = (attrs.match(/secao="([^"]*)"/) || [])[1] || 'tudo'
    return renderers.nativoPainel(secao)
  })

  out = out.replace(/<ListaPlacas\s*\/>/gi, () => renderers.listaPlacas())
  out = out.replace(/<Matriz\s*\/>/gi, () => renderers.matriz())
  out = out.replace(/<Pedidos\s*\/>/gi, () => renderers.pedidos())
  out = out.replace(/<PainelTracker\s*\/>/gi, () => renderers.painelTracker())

  return out
}

export function resolveDocHref(href, currentRoute) {
  if (!href) return '#'
  if (/^(https?:|mailto:|#)/.test(href)) return href
  try {
    const base = 'https://local.app' + (currentRoute.endsWith('/') ? currentRoute : currentRoute.replace(/[^/]+$/, ''))
    const u = new URL(href, base)
    return u.pathname + u.hash
  } catch {
    return href
  }
}

export function renderMarkdownDocument(rawBody, currentRoute, renderers) {
  const headings = []
  const withContainers = preprocessContainers(rawBody)
  const withDirectives = preprocessDirectives(withContainers, renderers)

  const markedInstance = new Marked({
    gfm: true,
    breaks: false,
  })

  markedInstance.use({
    renderer: {
      heading({ tokens, depth }) {
        const html = this.parser.parseInline(tokens)
        const customMatch = html.match(/\s*\{#([a-zA-Z0-9_-]+)\}\s*$/)
        const cleanHtml = customMatch ? html.replace(customMatch[0], '') : html
        const plainText = cleanHtml.replace(/<[^>]+>/g, '').trim()
        const id = customMatch ? customMatch[1] : slugifyHeading(plainText)
        if (depth === 2 || depth === 3) {
          headings.push({ id, text: plainText, depth })
        }
        return `<h${depth} id="${escapeHtml(id)}">${cleanHtml}</h${depth}>\n`
      },
      link({ href, title, tokens }) {
        const text = this.parser.parseInline(tokens)
        const resolved = resolveDocHref(href, currentRoute)
        const isExternal = /^https?:\/\//.test(resolved)
        const targetAttr = isExternal ? ' target="_blank" rel="noopener noreferrer"' : ''
        const dataLink = !isExternal && !resolved.startsWith('#') ? ` data-link="${escapeHtml(resolved)}"` : ''
        const titleAttr = title ? ` title="${escapeHtml(title)}"` : ''
        return `<a href="${escapeHtml(resolved)}"${dataLink}${titleAttr}${targetAttr}>${text}</a>`
      },
    },
  })

  let html = markedInstance.parse(withDirectives)

  // Wrap raw markdown tables (outside existing .tbl) in .table-wrap for clean horizontal scrolling
  html = html.replace(/(?<!<div class="tbl">)(?<!<div class="tbl dense">)<table\b[\s\S]*?<\/table>/g, (tbl) => {
    return `<div class="table-wrap">${tbl}</div>`
  })

  // Rewrite relative <a href="./..."> inside raw HTML snippets (e.g. cartoes in docs/funciona/index.md)
  html = html.replace(/<a\b([^>]*?)href="([^"]+)"([^>]*)>/g, (_m, pre, href, post) => {
    if (/^(https?:|mailto:|#)/.test(href) || /data-link=/.test(pre + post)) {
      return `<a${pre}href="${href}"${post}>`
    }
    const resolved = resolveDocHref(href, currentRoute)
    return `<a${pre}href="${escapeHtml(resolved)}" data-link="${escapeHtml(resolved)}"${post}>`
  })

  // Replace legacy VitePress <i class="i i-..."></i> icon placeholders with inline Lucide SVGs
  html = html.replace(/<i\s+class="i\s+i-([a-z0-9-]+)"[^>]*><\/i>/gi, (_m, name) => {
    const mapped = INLINE_ICON_MAP[name] || 'file'
    const colorCls =
      name === 'ok'
        ? 'inline-block w-4 h-4 text-emerald-600 dark:text-emerald-400 align-text-bottom'
        : name === 'nao'
        ? 'inline-block w-4 h-4 text-rose-600 dark:text-rose-400 align-text-bottom'
        : name === 'alerta'
        ? 'inline-block w-4 h-4 text-amber-600 dark:text-amber-400 align-text-bottom'
        : 'inline-block w-5 h-5 text-blue-600 dark:text-blue-400 mb-2'
    return icon(mapped, colorCls)
  })

  return { html, headings }
}
