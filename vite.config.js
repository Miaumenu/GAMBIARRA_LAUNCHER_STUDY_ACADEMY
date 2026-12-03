import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import fs from 'node:fs'
import path from 'node:path'
import { montar, llms, NOME_PLATAFORMA, PLATAFORMAS, CONFIANCA, REPO } from './scripts/relatorios.mjs'

const ROOT = process.cwd()
const VIRTUAL_DATA_ID = 'virtual:study-data'
const RESOLVED_DATA_ID = '\0' + VIRTUAL_DATA_ID
const VIRTUAL_DOCS_ID = 'virtual:study-docs'
const RESOLVED_DOCS_ID = '\0' + VIRTUAL_DOCS_ID

const ROTULOS_NATIVO = {
  Ghidra: 'Ghidra',
  jogo: 'Com o jogo rodando',
  PE: 'Leitura do executável',
  projeto: 'Código do projeto',
  disasm: 'Disassembly',
  DRED: 'Com o jogo rodando',
  log: 'Com o jogo rodando',
  'jogo/log': 'Com o jogo rodando',
  'manual AMD': 'Manual da AMD',
}

function lerJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf-8'))
}

function lerTexto(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf-8')
}

function parseFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/)
  if (!match) return { meta: {}, body: raw }
  const meta = {}
  for (const line of match[1].split(/\r?\n/)) {
    const kv = line.match(/^(\w+):\s*(.*)$/)
    if (kv) {
      meta[kv[1]] = kv[2].replace(/^["']|["']$/g, '').trim()
    }
  }
  return { meta, body: raw.slice(match[0].length) }
}

function stripInlineMd(str) {
  return str
    .replace(/<[^>]+>/g, '')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .trim()
}

function extractFirstLink(cell) {
  const m = cell.match(/\[([^\]]+)\]\(([^)]+)\)/)
  if (!m) return { refLabel: null, refLink: null }
  return { refLabel: m[1].trim(), refLink: m[2].trim() }
}

function parseNaoFunciona() {
  const raw = lerTexto('docs/funciona/nao-funciona.md')
  const { body } = parseFrontmatter(raw)
  const rows = []
  for (const line of body.split(/\r?\n/)) {
    if (!line.startsWith('|') || line.startsWith('|---') || line.includes('| O que foi tentado |')) continue
    const cols = line
      .split('|')
      .slice(1, -1)
      .map((c) => c.trim())
    if (cols.length < 3) continue
    const { refLabel, refLink } = extractFirstLink(cols[2])
    rows.push({
      tentado: stripInlineMd(cols[0]),
      resultado: stripInlineMd(cols[1]),
      refLabel,
      refLink,
    })
  }
  return rows
}

function parseProblemas() {
  const raw = lerTexto('docs/problemas/index.md')
  const { body } = parseFrontmatter(raw)
  const principais = []
  for (const m of body.matchAll(/<a class="cprob" href="([^"]+)">[\s\S]*?<h3>([^<]+)<\/h3><p>([^<]+)<\/p><\/a>/g)) {
    const href = m[1].startsWith('./') ? '/problemas/' + m[1].slice(2) : m[1]
    principais.push({
      link: href,
      titulo: m[2].trim(),
      resumo: m[3].trim(),
    })
  }

  const outros = []
  for (const line of body.split(/\r?\n/)) {
    if (!line.startsWith('|') || line.startsWith('|---') || line.includes('| Sintoma |')) continue
    const cols = line
      .split('|')
      .slice(1, -1)
      .map((c) => c.trim())
    if (cols.length < 4) continue
    const { refLabel, refLink } = extractFirstLink(cols[3])
    outros.push({
      sintoma: stripInlineMd(cols[0]),
      sinal: stripInlineMd(cols[1]),
      causa: stripInlineMd(cols[2]),
      acao: stripInlineMd(cols[3]),
      refLabel,
      refLink,
    })
  }
  return { principais, outros }
}

function parseReceitasDetalhes() {
  const idxRaw = lerTexto('docs/funciona/index.md')
  const summaries = {}
  for (const m of idxRaw.matchAll(/<span class="id">(R-\d{3})<\/span><h3>([^<]+)<\/h3><p>([^<]+)<\/p>/g)) {
    summaries[m[1]] = { tituloLongo: m[2].trim(), resumo: m[3].trim() }
  }

  const detalhes = {}
  for (const file of fs.readdirSync(path.join(ROOT, 'docs/funciona'))) {
    if (!/^r-\d{3}/.test(file) || !file.endsWith('.md')) continue
    const id = file.slice(0, 5).toUpperCase()
    const raw = lerTexto(`docs/funciona/${file}`)
    const refMatch = raw.match(/\*\*Detalhes no estudo:\*\*\s*\[([^\]]+)\]\(([^)]+)\)/)
    detalhes[id] = {
      ...(summaries[id] || {}),
      refLabel: refMatch ? refMatch[1].trim() : null,
      refLink: refMatch ? refMatch[2].trim() : null,
    }
  }
  return detalhes
}

function buildNativoData() {
  const d = lerJson('dados/nativo.json')
  const md = lerTexto('docs/nativo/a-mapear.md')
  const partes = md.split(/\n(?=## )/).slice(1)
  const secoes = partes
    .map((p) => {
      const tituloMatch = p.match(/^## (.+)$/m)
      const titulo = tituloMatch ? tituloMatch[1] : ''
      let total = 0
      const itens = p.split(/\n(?=- )/).slice(1).filter((i) => /\*\*\[[^\]]+\]/.test(i))
      for (const _it of itens) total++
      return { titulo, total }
    })
    .filter((s) => s.total)

  const porTipo = {}
  for (const p of partes) {
    const itens = p.split(/\n(?=- )/).slice(1).filter((i) => /\*\*\[[^\]]+\]/.test(i))
    for (const it of itens) {
      for (const m of it.matchAll(/\*\*\[([^\]]+)\]\*\*/g)) {
        for (const t of m[1].split(/\s*\+\s*|\//)) {
          const k = ROTULOS_NATIVO[t.trim()] || t.trim()
          porTipo[k] = (porTipo[k] || 0) + 1
        }
      }
    }
  }

  return {
    ...d,
    secoes,
    porTipo,
    faltam: secoes.reduce((a, s) => a + s.total, 0),
  }
}

function buildColaboradoresData(dadosMontados) {
  const lista = lerJson('colaboradores/colaboradores.json')
  const pessoas = lerJson('dados/pessoas.json')
  const placasBySlug = Object.fromEntries(dadosMontados.placas.map((p) => [p.slug, p]))

  return lista.map((login) => {
    const cfg = pessoas[login] || { placas: [], ideias: [] }
    const slugs = new Set(cfg.placas)
    for (const p of dadosMontados.placas) {
      if (p.autores.includes(login)) slugs.add(p.slug)
    }
    const minhas = [...slugs].map((s) => placasBySlug[s]).filter(Boolean)
    const relatorios = dadosMontados.relatorios.filter((r) => r.autor === login)

    const cards = minhas.map((p) => {
      const mesma = p.autores.filter((a) => a !== login && a !== 'estudo do projeto')
      const auto = []
      if (!p.relatorios.some((r) => r.autor === login)) {
        auto.push('Enviar o primeiro relatório desta placa.')
      }
      const semTeste = p.receitas.filter((r) => r.vale !== false && !r.relatos.length).map((r) => r.id)
      if (semTeste.length) {
        auto.push(`Reproduzir as receitas que valem para esta placa e ainda não foram testadas nela: ${semTeste.join(', ')}.`)
      }
      if (p.motores.length && !p.motores.includes('GambiarraLauncher')) {
        auto.push('Rodar o GambiarraLauncher: ainda não há medição dele nesta placa.')
      }
      if (p.melhor && p.confianca === 'um') {
        auto.push(`Repetir a melhor configuração conhecida (${p.melhor.fps_real} fps reais) para confirmar o número.`)
      }
      return {
        slug: p.slug,
        nome: p.nome,
        plataforma: p.plataforma,
        ficha: p.ficha,
        mesma,
        auto,
        melhor: p.melhor ? { fps: p.melhor.fps_real, motor: p.melhor.motor } : null,
      }
    })

    const geral = []
    if (!minhas.length) {
      geral.push(
        `Dizer qual é a sua placa: abra um PR criando colaboradores/<plataforma>/<placa>/${login}/README.md. O site passa a mostrar as sugestões para ela.`
      )
      geral.push('Reproduzir R-001 (Agility SDK) e R-002 (DLLs reais): valem para qualquer placa e hoje só têm 1 relato.')
      geral.push('Testar em Intel ou Mac: ainda não há nenhum relatório nessas plataformas.')
    }

    return {
      login,
      url: 'https://github.com/' + login,
      pasta: minhas.length && relatorios.length ? 'enviou' : minhas.length ? 'pasta criada' : 'sem pasta',
      relatorios: relatorios.length,
      placas: cards,
      ideias: cfg.ideias,
      geral,
      repo: REPO,
    }
  })
}

function walkDocs(dir, list = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      walkDocs(full, list)
    } else if (entry.name.endsWith('.md') && !entry.name.includes('[placa]')) {
      list.push(full)
    }
  }
  return list
}

function fileToRoute(fullPath) {
  const rel = path.relative(path.join(ROOT, 'docs'), fullPath).replace(/\\/g, '/')
  if (rel === 'index.md') return '/'
  if (rel.endsWith('/index.md')) return '/' + rel.slice(0, -'index.md'.length)
  return '/' + rel.slice(0, -'.md'.length)
}

function collectStudyDocs() {
  const files = walkDocs(path.join(ROOT, 'docs'))
  const docs = {}
  for (const file of files) {
    const raw = fs.readFileSync(file, 'utf-8')
    const { meta, body } = parseFrontmatter(raw)
    const route = fileToRoute(file)
    const relPath = path.relative(path.join(ROOT, 'docs'), file).replace(/\\/g, '/')

    let cleaned = body
      .replace(/<script\s+setup>[\s\S]*?<\/script>/gi, '')
      .replace(/<div\s+class="painel-tracker"[^>]*><\/div>/gi, '<PainelTracker />')
      .trim()

    const h1 = cleaned.match(/^#\s+(.+)$/m)
    const title = meta.title || (h1 ? h1[1].replace(/<[^>]+>/g, '').trim() : route)

    docs[route] = {
      route,
      relPath,
      title,
      description: meta.description || '',
      aside: meta.aside !== 'false',
      body: cleaned,
    }
  }
  return docs
}

function studyAcademyPlugin() {
  return {
    name: 'study-academy-data',
    resolveId(id) {
      if (id === VIRTUAL_DATA_ID) return RESOLVED_DATA_ID
      if (id === VIRTUAL_DOCS_ID) return RESOLVED_DOCS_ID
    },
    load(id) {
      if (id === RESOLVED_DATA_ID) {
        const dados = montar()
        const nativo = buildNativoData()
        const colaboradores = buildColaboradoresData(dados)
        const trackerHtml = lerTexto('docs/estudos/painel-tracker.html')
        const naoFunciona = parseNaoFunciona()
        const problemas = parseProblemas()
        const receitasDetalhes = parseReceitasDetalhes()
        const payload = {
          dados,
          nativo,
          colaboradores,
          trackerHtml,
          naoFunciona,
          problemas,
          receitasDetalhes,
          constantes: { NOME_PLATAFORMA, PLATAFORMAS, CONFIANCA, REPO },
        }
        return `export default ${JSON.stringify(payload)}`
      }
      if (id === RESOLVED_DOCS_ID) {
        const docs = collectStudyDocs()
        return `export default ${JSON.stringify(docs)}`
      }
    },
    configureServer(server) {
      const watchDirs = [path.join(ROOT, 'docs'), path.join(ROOT, 'dados'), path.join(ROOT, 'colaboradores')]
      for (const dir of watchDirs) {
        server.watcher.add(dir)
      }
      const invalidate = (file) => {
        if (file.includes('docs') || file.includes('dados') || file.includes('colaboradores')) {
          for (const vid of [RESOLVED_DATA_ID, RESOLVED_DOCS_ID]) {
            const mod = server.moduleGraph.getModuleById(vid)
            if (mod) server.moduleGraph.invalidateModule(mod)
          }
        }
      }
      server.watcher.on('change', invalidate)
      server.watcher.on('add', invalidate)
    },
    generateBundle() {
      const d = montar()
      this.emitFile({ type: 'asset', fileName: 'dados.json', source: JSON.stringify(d, null, 2) })
      this.emitFile({ type: 'asset', fileName: 'llms.txt', source: llms(d) })
    },
  }
}

export default defineConfig({
  plugins: [tailwindcss(), studyAcademyPlugin()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
})
