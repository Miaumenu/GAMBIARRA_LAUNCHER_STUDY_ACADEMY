// Lê colaboradores/ no build: quem está na lista e em quais plataformas já tem pasta.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../colaboradores')
const PLATAFORMAS = ['amd', 'nvidia', 'intel', 'mac']

export default {
  watch: ['../../colaboradores/**'],
  load() {
    const lista = JSON.parse(fs.readFileSync(path.join(raiz, 'colaboradores.json'), 'utf-8'))
    return lista.map((login) => {
      const pastas = PLATAFORMAS.filter((p) => fs.existsSync(path.join(raiz, p, login)))
      const contribuicoes = pastas.reduce((n, p) => n + fs.readdirSync(path.join(raiz, p, login))
        .filter((f) => /^\d{4}-\d{2}-\d{2}_\d{4}_.+\.md$/.test(f)).length, 0)
      return { login, pastas, contribuicoes }
    })
  },
}
