import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  Ban,
  BarChart3,
  Binary,
  BookOpen,
  Bug,
  ChartNoAxesCombined,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ClipboardCheck,
  Code2,
  Compass,
  Cpu,
  ExternalLink,
  FileCode2,
  FileText,
  Filter,
  Flame,
  FlaskConical,
  Gamepad2,
  Gauge,
  GitBranch,
  GitPullRequest,
  Gpu,
  HardDrive,
  History,
  House,
  Layers,
  LayoutDashboard,
  Library,
  ListChecks,
  Menu,
  Microscope,
  Minus,
  Monitor,
  MonitorOff,
  Moon,
  Network,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Scale,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Terminal,
  TestTube,
  UserRound,
  Users,
  Wrench,
  X,
  XCircle,
  Zap,
} from 'lucide'

const ICONS = {
  activity: Activity,
  alert: AlertTriangle,
  'arrow-left': ArrowLeft,
  'arrow-right': ArrowRight,
  award: Award,
  ban: Ban,
  binary: Binary,
  book: BookOpen,
  'book-open': BookOpen,
  bug: Bug,
  chart: BarChart3,
  'chart-no-axes-combined': ChartNoAxesCombined,
  check: Check,
  'check-circle': CheckCircle2,
  checklist: ListChecks,
  'chevron-down': ChevronDown,
  'chevron-right': ChevronRight,
  'chevron-up': ChevronUp,
  'clipboard-check': ClipboardCheck,
  'code-2': Code2,
  compass: Compass,
  cpu: Cpu,
  'external-link': ExternalLink,
  file: FileText,
  'file-code': FileCode2,
  'file-text': FileText,
  filter: Filter,
  flame: Flame,
  'flask-conical': FlaskConical,
  'gamepad-2': Gamepad2,
  gauge: Gauge,
  'git-branch': GitBranch,
  'git-pull-request': GitPullRequest,
  gpu: Gpu,
  'hard-drive': HardDrive,
  history: History,
  house: House,
  layers: Layers,
  'layout-dashboard': LayoutDashboard,
  library: Library,
  menu: Menu,
  microscope: Microscope,
  minus: Minus,
  monitor: Monitor,
  'monitor-off': MonitorOff,
  moon: Moon,
  network: Network,
  package: Package,
  'panel-left-close': PanelLeftClose,
  'panel-left-open': PanelLeftOpen,
  scale: Scale,
  search: Search,
  settings: Settings,
  shield: ShieldCheck,
  'shield-alert': ShieldAlert,
  'shield-check': ShieldCheck,
  sliders: SlidersHorizontal,
  sun: Sun,
  terminal: Terminal,
  'test-tube': TestTube,
  'user-round': UserRound,
  users: Users,
  wrench: Wrench,
  x: X,
  'x-circle': XCircle,
  zap: Zap,
}

export function icon(name, cls = 'w-4 h-4') {
  const def = ICONS[name]
  if (!def) return ''
  const renderNode = ([tag, attrs, children = []]) => {
    const attrStr = Object.entries(attrs || {})
      .map(([k, v]) => `${k}="${escapeAttr(String(v))}"`)
      .join(' ')
    const childStr = children.map(renderNode).join('')
    return `<${tag} ${attrStr}>${childStr}</${tag}>`
  }

  if (Array.isArray(def)) {
    const inner = def.map(renderNode).join('')
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="${escapeAttr(cls)} shrink-0" aria-hidden="true">${inner}</svg>`
  }
  return ''
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function escapeAttr(str) {
  return escapeHtml(str)
}

export function fmtNum(val) {
  if (val == null || val === '') return '—'
  return String(val).replace('.', ',')
}

/**
 * Sistema padronizado de classificação de status em todo o site:
 * - comprovado (verde)
 * - experimental (amarelo/âmbar)
 * - reprovado (vermelho)
 * - investigacao (azul)
 * - nao-testado (cinza)
 */
export const STATUS_META = {
  comprovado: {
    label: 'Comprovado',
    cls: 'border-emerald-300 dark:border-emerald-500/40 bg-emerald-50/70 dark:bg-emerald-950/35 text-emerald-800 dark:text-emerald-300',
    dot: 'bg-emerald-500',
  },
  experimental: {
    label: 'Experimental',
    cls: 'border-amber-300 dark:border-amber-500/40 bg-amber-50/70 dark:bg-amber-950/35 text-amber-800 dark:text-amber-300',
    dot: 'bg-amber-500',
  },
  reprovado: {
    label: 'Reprovado',
    cls: 'border-rose-300 dark:border-rose-500/40 bg-rose-50/70 dark:bg-rose-950/35 text-rose-800 dark:text-rose-300',
    dot: 'bg-rose-500',
  },
  investigacao: {
    label: 'Em investigação',
    cls: 'border-blue-300 dark:border-blue-500/40 bg-blue-50/70 dark:bg-blue-950/35 text-blue-800 dark:text-blue-300',
    dot: 'bg-blue-500',
  },
  'nao-testado': {
    label: 'Não testado',
    cls: 'border-slate-300 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300',
    dot: 'bg-slate-400',
  },
}

export function renderStatusBadge(statusKey, customLabel = null) {
  const meta = STATUS_META[statusKey] || STATUS_META['nao-testado']
  const text = customLabel || meta.label
  return `<span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-[11px] font-semibold whitespace-nowrap ${meta.cls}"><span class="w-1.5 h-1.5 rounded-full ${meta.dot}" aria-hidden="true"></span><span>${escapeHtml(text)}</span></span>`
}

export const CONFIANCA_META = {
  consenso: {
    label: 'Comprovado · Consenso',
    desc: '3+ pessoas em placas diferentes',
    textClass: 'text-emerald-700 dark:text-emerald-400',
    glyph: '●',
    status: 'comprovado',
  },
  reproduzido: {
    label: 'Comprovado · Reproduzido',
    desc: '2+ pessoas com o mesmo resultado',
    textClass: 'text-emerald-700 dark:text-emerald-400',
    glyph: '●',
    status: 'comprovado',
  },
  um: {
    label: 'Experimental · 1 relato',
    desc: 'Funcionou em 1 máquina; aguarda reprodução',
    textClass: 'text-amber-700 dark:text-amber-400',
    glyph: '◐',
    status: 'experimental',
  },
  divergente: {
    label: 'Em investigação · Divergente',
    desc: 'Resultados opostos na mesma placa',
    textClass: 'text-blue-700 dark:text-blue-400',
    glyph: '▲',
    status: 'investigacao',
  },
  nenhum: {
    label: 'Não testado',
    desc: 'Ainda sem medição enviada',
    textClass: 'text-slate-500 dark:text-slate-400',
    glyph: '○',
    status: 'nao-testado',
  },
}

export function renderConfidence(nivel, antigo = false) {
  const parts = []
  if (nivel && CONFIANCA_META[nivel]) {
    const c = CONFIANCA_META[nivel]
    parts.push(
      `<span class="inline-flex items-center gap-1.5 text-xs font-semibold ${c.textClass}" title="${escapeAttr(c.desc)}"><span aria-hidden="true">${c.glyph}</span><span>${escapeHtml(c.label)}</span></span>`
    )
  }
  if (antigo) {
    parts.push(
      `<span class="text-xs font-medium text-slate-500 dark:text-slate-400" title="Último relato há mais de 90 dias">· antigo</span>`
    )
  }
  return parts.join(' ')
}

export const PLATFORM_ACCENT = {
  amd: {
    name: 'AMD',
    bar: 'bg-[#c8323c] dark:bg-[#f87171]',
    text: 'text-[#c8323c] dark:text-[#f87171]',
  },
  nvidia: {
    name: 'NVIDIA',
    bar: 'bg-[#15803d] dark:bg-[#4ade80]',
    text: 'text-[#15803d] dark:text-[#4ade80]',
  },
  intel: {
    name: 'Intel',
    bar: 'bg-[#0284c7] dark:bg-[#38bdf8]',
    text: 'text-[#0284c7] dark:text-[#38bdf8]',
  },
  mac: {
    name: 'Apple Mac',
    bar: 'bg-slate-500 dark:bg-slate-400',
    text: 'text-slate-600 dark:text-slate-400',
  },
}
