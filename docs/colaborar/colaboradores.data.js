// Colaboradores: quem está na lista, em que placa tem pasta e o que pode contribuir.
// Sugestões automáticas (do que falta em cada placa) + ideias escritas em dados/pessoas.json.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { montar, REPO } from '../../scripts/relatorios.mjs'

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const lerJson = (p) => JSON.parse(fs.readFileSync(path.join(raiz, p), 'utf-8'))

export default {
  watch: ['../../colaboradores/**', '../../dados/*.json'],
  load() {
    const lista = lerJson('colaboradores/colaboradores.json')
    const pessoas = lerJson('dados/pessoas.json')
    const d = montar()
    const placas = Object.fromEntries(d.placas.map((p) => [p.slug, p]))

    return lista.map((login) => {
      const cfg = pessoas[login] || { placas: [], ideias: [] }
      // placas: as declaradas + as que têm pasta com o login
      const slugs = new Set(cfg.placas)
      for (const p of d.placas) if (p.autores.includes(login)) slugs.add(p.slug)
      const minhas = [...slugs].map((s) => placas[s]).filter(Boolean)

      const relatorios = d.relatorios.filter((r) => r.autor === login)
      const cards = minhas.map((p) => {
        const mesma = p.autores.filter((a) => a !== login && a !== 'estudo do projeto')
        const auto = []
        if (!p.relatorios.some((r) => r.autor === login)) auto.push('Enviar o primeiro relatório desta placa.')
        const semTeste = p.receitas.filter((r) => r.vale !== false && !r.relatos.length).map((r) => r.id)
        if (semTeste.length) auto.push(`Reproduzir as receitas que valem para esta placa e ainda não foram testadas nela: ${semTeste.join(', ')}.`)
        if (p.relatorios.length && !p.motores.includes('GambiarraLauncher')) auto.push('Rodar o GambiarraLauncher: ainda não há medição dele nesta placa.')
        if (p.melhor && p.confianca === 'um') auto.push(`Repetir a melhor configuração conhecida (${p.melhor.fps_real} fps reais) para confirmar o número.`)
        return { slug: p.slug, nome: p.nome, plataforma: p.plataforma, ficha: p.ficha, mesma, auto, melhor: p.melhor ? { fps: p.melhor.fps_real, motor: p.melhor.motor } : null }
      })
      const geral = []
      if (!minhas.length) {
        geral.push('Dizer qual é a sua placa: abra um PR criando colaboradores/<plataforma>/<placa>/' + login + '/README.md. O site passa a mostrar as sugestões para ela.')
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
  },
}
