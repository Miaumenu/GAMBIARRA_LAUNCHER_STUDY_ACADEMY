// Dados do site montados a partir de colaboradores/ e dados/ a cada build (scripts/relatorios.mjs).
import { montar } from '../../../scripts/relatorios.mjs'

export default {
  watch: ['../../../colaboradores/**/*.md', '../../../dados/*.json'],
  load() {
    return montar()
  },
}
