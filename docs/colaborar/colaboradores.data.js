// Lê colaboradores/ no build: quem está na lista e em quais placas já tem pasta.
// Estrutura: colaboradores/<plataforma>/<placa>/<login>/
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../colaboradores')
const PLATAFORMAS = ['amd', 'nvidia', 'intel', 'mac']
const ehPasta = (p) => fs.existsSync(p) && fs.statSync(p).isDirectory()

function contribuicoes(dir) {
  let n = 0
  for (const f of fs.readdirSync(dir)) {
    const c = path.join(dir, f)
    if (ehPasta(c)) n += contribuicoes(c)
    else if (/^\d{4}-\d{2}-\d{2}_\d{4}_.+\.md$/.test(f)) n++
  }
  return n
}

export default {
  watch: ['../../colaboradores/**'],
  load() {
    const lista = JSON.parse(fs.readFileSync(path.join(raiz, 'colaboradores.json'), 'utf-8'))
    const porLogin = Object.fromEntries(lista.map((l) => [l, { login: l, placas: [], contribuicoes: 0 }]))
    for (const p of PLATAFORMAS) {
      const dp = path.join(raiz, p)
      if (!ehPasta(dp)) continue
      for (const placa of fs.readdirSync(dp)) {
        const dPlaca = path.join(dp, placa)
        if (!ehPasta(dPlaca)) continue
        for (const login of fs.readdirSync(dPlaca)) {
          const dLogin = path.join(dPlaca, login)
          if (!ehPasta(dLogin) || !porLogin[login]) continue
          porLogin[login].placas.push(`${p} · ${placa}`)
          porLogin[login].contribuicoes += contribuicoes(dLogin)
        }
      }
    }
    return Object.values(porLogin)
  },
}
