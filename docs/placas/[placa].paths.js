// Uma página por placa: as da ficha (dados/placas.json) e as que aparecem nas pastas.
import { montar } from '../../scripts/relatorios.mjs'

export default {
  watch: ['../../colaboradores/**/*.md', '../../dados/*.json'],
  paths() {
    return montar().placas.map((p) => ({ params: { placa: p.slug, title: p.nome } }))
  },
}
