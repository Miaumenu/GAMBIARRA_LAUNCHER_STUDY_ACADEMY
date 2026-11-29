// Native: dados do painel (dados/nativo.json) + contagem de itens que faltam, lida de docs/nativo/a-mapear.md.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const ROTULOS = { Ghidra: 'Ghidra', jogo: 'Com o jogo rodando', PE: 'Leitura do executável', projeto: 'Código do projeto', disasm: 'Disassembly', DRED: 'Com o jogo rodando', log: 'Com o jogo rodando', 'jogo/log': 'Com o jogo rodando', 'manual AMD': 'Manual da AMD' }

export default {
  watch: ['../../../dados/nativo.json', '../../nativo/a-mapear.md'],
  load() {
    const d = JSON.parse(fs.readFileSync(path.join(raiz, 'dados/nativo.json'), 'utf-8'))
    const md = fs.readFileSync(path.join(raiz, 'docs/nativo/a-mapear.md'), 'utf-8')
    const partes = md.split(/\n(?=## )/).slice(1)
    const secoes = partes.map((p) => {
      const titulo = p.match(/^## (.+)$/m)[1]
      const tags = {}
      let total = 0
      // um item é uma linha que começa com "- " seguida de continuações, até a próxima "- " ou linha em branco
      const itens = p.split(/\n(?=- )/).slice(1).filter((i) => /\*\*\[[^\]]+\]/.test(i))
      for (const it of itens) {
        total++
        for (const m of it.matchAll(/\*\*\[([^\]]+)\]\*\*/g)) for (const t of m[1].split(/\s*\+\s*|\//)) tags[t.trim()] = (tags[t.trim()] || 0) + 1
      }
      return { titulo, total }
    }).filter((s) => s.total)
    const porTipo = {}
    for (const p of partes) for (const m of p.split(/\n(?=- )/).slice(1).filter((i) => /\*\*\[[^\]]+\]/.test(i)).flatMap((i) => [...i.matchAll(/\*\*\[([^\]]+)\]\*\*/g)])) for (const t of m[1].split(/\s*\+\s*|\//)) { const k = ROTULOS[t.trim()] || t.trim(); porTipo[k] = (porTipo[k] || 0) + 1 }
    return { ...d, secoes, porTipo, faltam: secoes.reduce((a, s) => a + s.total, 0) }
  },
}
