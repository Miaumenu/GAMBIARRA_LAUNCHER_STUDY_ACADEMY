// Lê todos os relatórios de colaboradores/ e os catálogos de dados/ e monta o que o site mostra:
// páginas por placa, estado das receitas, pedidos de teste e o arquivo de dados para IA.
// É o único lugar com essas regras; o site, a verificação e o dados.json usam este módulo.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const REPO = 'https://github.com/Miaumenu/GAMBIARRA_LAUNCHER_STUDY_ACADEMY'
import { PLATAFORMAS, DIAS_ANTIGO, META_FPS, CONFIANCA } from './constantes.mjs'
export * from './constantes.mjs'

const ehPasta = (p) => fs.existsSync(p) && fs.statSync(p).isDirectory()
const lerJson = (p) => JSON.parse(fs.readFileSync(p, 'utf-8'))
const semLeia = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith('_')))

export function cabecalho(texto) {
  const m = texto.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  return Object.fromEntries((m ? m[1] : '').split(/\r?\n/)
    .map((l) => l.match(/^(\w+):\s*(.*)$/)).filter(Boolean)
    .map((x) => [x[1], x[2].replace(/^"|"$/g, '').trim()]))
}

const numero = (v) => {
  if (v == null || v === '' || v === '-') return null
  const n = Number(String(v).replace(',', '.'))
  return Number.isFinite(n) ? n : null
}

// Qual motor foi usado, pelo texto do campo fork.
export function motor(fork = '') {
  const f = fork.toLowerCase()
  if (f.includes('gambiarra')) return 'GambiarraLauncher'
  if (/victory|acontese/.test(f)) return 'Motor de referência'
  return 'Outro'
}

// estado do relatório → resultado para contar reproduções
const RESULTADO = { 'funcionou-1-maquina': 'ok', confirmado: 'ok', 'nao-funciona': 'falhou', estudo: 'em-teste' }

function item(texto, rotulo) {
  const m = texto.match(new RegExp(`\\*\\*${rotulo}[^*]*:\\*\\*\\s*(.+)`, 'i'))
  return m ? m[1].trim() : ''
}

function lerRelatorios() {
  const lista = []
  const base = path.join(RAIZ, 'colaboradores')
  for (const plataforma of PLATAFORMAS) {
    const dp = path.join(base, plataforma)
    if (!ehPasta(dp)) continue
    for (const placa of fs.readdirSync(dp)) {
      const dPlaca = path.join(dp, placa)
      if (!ehPasta(dPlaca)) continue
      for (const login of fs.readdirSync(dPlaca)) {
        const dLogin = path.join(dPlaca, login)
        if (!ehPasta(dLogin)) continue
        for (const arq of fs.readdirSync(dLogin)) {
          if (!/^\d{4}-\d{2}-\d{2}_\d{4}_.+\.md$/.test(arq)) continue
          const texto = fs.readFileSync(path.join(dLogin, arq), 'utf-8')
          const c = cabecalho(texto)
          const rel = `colaboradores/${plataforma}/${placa}/${login}/${arq}`
          lista.push({
            id: arq.replace(/\.md$/, ''),
            caminho: rel,
            url: `${REPO}/blob/main/${rel}`,
            autor: login,
            plataforma, placa,
            data: c.data || arq.slice(0, 10),
            hora: c.hora || '',
            titulo: (texto.match(/^#\s+(.+)$/m) || [, c.nome || arq])[1].trim(),
            fork: c.fork || '',
            motor: motor(c.fork),
            estado: c.estado || 'estudo',
            resultado: RESULTADO[c.estado] || 'em-teste',
            receita: /^R-\d{3}$/.test(c.receita || '') ? c.receita : null,
            fps_real: numero(c.fps_real),
            fps_exibido: numero(c.fps_exibido),
            quem_ganha: item(texto, 'Quem ganha'),
            repetir: item(texto, 'O que d[áa] para repetir'),
          })
        }
      }
    }
  }
  return lista.sort((a, b) => (b.data + b.hora).localeCompare(a.data + a.hora))
}

const diasDesde = (data, hoje) => Math.floor((hoje - new Date(data + 'T12:00:00Z')) / 86400000)
const mediana = (xs) => {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b), m = s.length >> 1
  return s.length % 2 ? s[m] : +((s[m - 1] + s[m]) / 2).toFixed(1)
}

function valePara(regra, ficha) {
  if (!ficha) return null
  if ('mesh' in regra && ficha.mesh !== regra.mesh) return false
  if ('vram_gb_max' in regra && !(ficha.vram_gb <= regra.vram_gb_max)) return false
  if (regra.plataformas && !regra.plataformas.includes(ficha.plataforma)) return false
  return true
}

export function montar(hoje = new Date()) {
  const fichas = semLeia(lerJson(path.join(RAIZ, 'dados/placas.json')))
  const catalogoReceitas = semLeia(lerJson(path.join(RAIZ, 'dados/receitas.json')))
  const relatorios = lerRelatorios()
  // Medições do estudo original (dados/placas.json) contam como relatos do "estudo do projeto".
  for (const [slug, f] of Object.entries(fichas)) for (const m of f.medicoes_do_estudo || []) relatorios.push({
    id: `estudo-${slug}-${m.data}`, caminho: null, url: m.link, autor: 'estudo do projeto', estudo: true,
    plataforma: f.plataforma, placa: slug, data: m.data, hora: '', titulo: m.titulo, fork: m.motor, motor: m.motor,
    estado: 'funcionou-1-maquina', resultado: 'ok', receita: null, fps_real: m.fps_real ?? null, fps_exibido: m.fps_exibido ?? null,
    quem_ganha: '', repetir: '',
  })
  relatorios.sort((a, b) => (b.data + b.hora).localeCompare(a.data + a.hora))
  for (const r of relatorios) r.antigo = diasDesde(r.data, hoje) > DIAS_ANTIGO

  // Receitas: relatos do estudo + relatórios que dizem "receita: R-00X".
  const receitas = Object.entries(catalogoReceitas).map(([id, rc]) => {
    const relatos = [
      ...rc.relatos_do_estudo.map((x) => ({ quem: 'estudo do projeto', placa: x.placa, data: x.data, resultado: x.resultado, url: rc.link, motor: 'GambiarraLauncher' })),
      ...relatorios.filter((r) => r.receita === id && r.resultado !== 'em-teste')
        .map((r) => ({ quem: r.autor, placa: r.placa, data: r.data, resultado: r.resultado, url: r.url, motor: r.motor })),
    ]
    const ok = relatos.filter((x) => x.resultado === 'ok')
    const pessoas = new Set(ok.map((x) => x.quem))
    const placasOk = new Set(ok.map((x) => x.placa))
    const divergente = relatos.some((x) => x.resultado === 'falhou' && placasOk.has(x.placa))
    const confianca = divergente ? 'divergente' : pessoas.size >= 3 && placasOk.size >= 2 ? 'consenso' : pessoas.size >= 2 ? 'reproduzido' : pessoas.size === 1 ? 'um' : 'nenhum'
    const ultimo = relatos.map((x) => x.data).sort().pop() || null
    const placasQueValem = Object.keys(fichas).filter((p) => valePara(rc.vale_para, fichas[p]))
    return {
      id, ...rc, relatos, confianca, pessoas: pessoas.size, ultimo,
      antigo: ultimo ? diasDesde(ultimo, hoje) > DIAS_ANTIGO : false,
      placas_que_valem: placasQueValem,
      placas_sem_teste: placasQueValem.filter((p) => !relatos.some((x) => x.placa === p)),
    }
  })

  // Placas: tudo o que existe na ficha ou nas pastas.
  const nomesPlacas = [...new Set([...Object.keys(fichas), ...relatorios.map((r) => r.placa)])].sort()
  const placas = nomesPlacas.map((slug) => {
    const ficha = fichas[slug] || null
    const rs = relatorios.filter((r) => r.placa === slug)
    const autores = [...new Set(rs.map((r) => r.autor))]
    const validos = rs.filter((r) => r.resultado !== 'falhou' && r.fps_real != null)
    const melhor = [...validos].sort((a, b) => b.fps_real - a.fps_real || (b.data + b.hora).localeCompare(a.data + a.hora))[0] || null
    const melhorPorAutor = autores.map((a) => Math.max(...validos.filter((r) => r.autor === a).map((r) => r.fps_real))).filter(Number.isFinite)
    const alcancaram = melhor ? autores.filter((a) => validos.some((r) => r.autor === a && r.motor === melhor.motor && r.fps_real >= melhor.fps_real * 0.9)).length : 0
    const confianca = !melhor ? 'nenhum' : alcancaram >= 3 ? 'consenso' : alcancaram >= 2 ? 'reproduzido' : 'um'
    const recs = receitas.map((rc) => ({
      id: rc.id, titulo: rc.titulo, link: rc.link, nota: rc.nota,
      vale: valePara(rc.vale_para, ficha),
      relatos: rc.relatos.filter((x) => x.placa === slug),
    }))
    const ultimo = [...rs.map((r) => r.data), ...receitas.flatMap((rc) => rc.relatos.filter((x) => x.placa === slug).map((x) => x.data))].sort().pop() || null
    return {
      slug,
      nome: ficha?.nome || slug,
      plataforma: ficha?.plataforma || rs[0]?.plataforma || null,
      ficha,
      relatorios: rs,
      autores,
      // o motor só conta quando houve medição de fps com ele (estudo sem fps não diz qual motor roda na placa)
      motores: [...new Set(rs.filter((r) => r.fps_real != null).map((r) => r.motor))],
      melhor, confianca,
      tipico: mediana(melhorPorAutor),
      ultimo,
      antigo: ultimo ? diasDesde(ultimo, hoje) > DIAS_ANTIGO : false,
      receitas: recs,
    }
  })

  // Pedidos de teste: o que falta para cada coisa ficar confiável.
  const pedidos = []
  for (const rc of receitas) {
    if (rc.confianca === 'um') pedidos.push({ tipo: 'confirmar-receita', prioridade: 1, texto: `Confirmar ${rc.id} (${rc.titulo}) numa segunda máquina`, link: rc.link, placas: rc.placas_sem_teste })
    if (rc.confianca === 'divergente') pedidos.push({ tipo: 'divergente', prioridade: 0, texto: `${rc.id} (${rc.titulo}): resultados opostos na mesma placa`, link: rc.link, placas: [] })
    if (rc.antigo) pedidos.push({ tipo: 'antigo', prioridade: 2, texto: `${rc.id}: último teste há mais de ${DIAS_ANTIGO} dias`, link: rc.link, placas: [] })
  }
  for (const p of placas) {
    if (!p.ficha) pedidos.push({ tipo: 'ficha', prioridade: 2, texto: `${p.nome}: falta a ficha da placa em dados/placas.json`, link: `/placas/${p.slug}`, placas: [p.slug] })
    if (p.motores.length && !p.motores.includes('GambiarraLauncher')) pedidos.push({ tipo: 'motor', prioridade: 1, texto: `${p.nome}: só há testes com o motor de referência; falta rodar o GambiarraLauncher`, link: `/placas/${p.slug}`, placas: [p.slug] })
    if (p.melhor && p.confianca === 'um') pedidos.push({ tipo: 'confirmar-placa', prioridade: 1, texto: `${p.nome}: o melhor resultado (${p.melhor.fps_real} fps reais) foi medido por uma pessoa só`, link: `/placas/${p.slug}`, placas: [p.slug] })
    if (!p.relatorios.length && !receitas.some((rc) => rc.relatos.some((x) => x.placa === p.slug))) pedidos.push({ tipo: 'sem-relato', prioridade: 2, texto: `${p.nome}: ninguém testou ainda`, link: `/placas/${p.slug}`, placas: [p.slug] })
    if (p.antigo) pedidos.push({ tipo: 'antigo', prioridade: 2, texto: `${p.nome}: último teste há mais de ${DIAS_ANTIGO} dias`, link: `/placas/${p.slug}`, placas: [p.slug] })
  }
  pedidos.sort((a, b) => a.prioridade - b.prioridade)

  return { gerado_em: hoje.toISOString(), meta_fps: META_FPS, dias_antigo: DIAS_ANTIGO, placas, receitas, relatorios, pedidos }
}

// Texto curto para IA: o que foi testado, por quem, em qual placa e com que confiança.
export const SITE = 'https://miaumenu.github.io/GAMBIARRA_LAUNCHER_STUDY_ACADEMY'
const abs = (u) => (u && u.startsWith('/') ? SITE + u : u)

export function llms(d) {
  const L = []
  L.push('# GambiarraLauncher · Study Academy', '')
  L.push('> Estudos abertos para rodar um título de Xbox Series em PCs Windows, rumo a 30 fps reais. Cada relatório é de um colaborador, numa placa, com um fork (motor). Dados completos: dados.json.', '')
  L.push(`Gerado em ${d.gerado_em}. Confiança: 1 relato; reproduzido (2+ pessoas); consenso (3+ pessoas em placas diferentes); divergente. Relato com mais de ${d.dias_antigo} dias conta como antigo.`, '')
  L.push('## Placas', '')
  for (const p of d.placas) {
    const f = p.ficha
    L.push(`### ${p.nome} (${p.slug})`)
    if (f) L.push(`- Ficha: ${f.arquitetura}; mesh shaders ${f.mesh ? 'sim' : 'não'}; onda ${f.onda}; VRAM ${f.vram}; ReBAR ${f.rebar ? 'sim' : 'não'}; faixa ${f.faixa}.`)
    L.push(`- Relatórios: ${p.relatorios.length}, de ${p.autores.length} pessoa(s); motores: ${p.motores.join(', ') || 'nenhum'}.`)
    if (p.melhor) L.push(`- Melhor resultado: ${p.melhor.fps_real} fps reais${p.melhor.fps_exibido ? ` (${p.melhor.fps_exibido} exibidos)` : ''}, ${p.melhor.motor}, por ${p.melhor.autor} em ${p.melhor.data} [${CONFIANCA[p.confianca].nome}]: ${abs(p.melhor.url)}`)
    const valem = p.receitas.filter((r) => r.vale).map((r) => r.id)
    if (valem.length) L.push(`- Receitas que valem: ${valem.join(', ')}.`)
    L.push('')
  }
  L.push('## Receitas', '')
  for (const r of d.receitas) L.push(`- ${r.id} ${r.titulo} (${r.nota}) — ${CONFIANCA[r.confianca].nome}, ${r.pessoas} pessoa(s), placas: ${[...new Set(r.relatos.map((x) => x.placa))].join(', ') || 'nenhuma'}.`)
  L.push('', '## Relatórios', '')
  for (const r of d.relatorios) L.push(`- ${r.data} ${r.autor} · ${r.placa} · ${r.motor} · ${r.estado}${r.fps_real != null ? ` · ${r.fps_real} fps reais` : ''}${r.fps_exibido != null ? ` / ${r.fps_exibido} exibidos` : ''} — ${r.titulo}: ${abs(r.url)}`)
  return L.join('\n') + '\n'
}
