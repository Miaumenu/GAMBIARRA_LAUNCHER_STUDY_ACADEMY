import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import './custom.css'

// Links antigos do site de página única (ex.: .../#tracker) levam para a página nova.
const ANTIGOS: Record<string, string> = {
  intro: 'estudos/visao-geral', fund: 'estudos/visao-geral', metodos: 'estudos/metodos',
  result: 'estudos/compatibilidade', nvidia: 'estudos/motor-referencia', disc: 'estudos/hipoteses',
  mapa: 'devkit/fontes-publicas', roteiro: 'estudos/conclusao', validade: 'estudos/hipoteses',
  concl: 'estudos/conclusao', tracker: 'estudos/tracker-rtx', gdkx: 'devkit/fontes-publicas',
  hw: 'estudos/conclusao', refs: 'referencias',
}

export default {
  extends: DefaultTheme,
  enhanceApp({ router }) {
    if (typeof window === 'undefined') return
    const base = '/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/'
    const id = window.location.hash.slice(1)
    if ((window.location.pathname === base || window.location.pathname === base + 'index.html') && ANTIGOS[id]) {
      router.go(base + ANTIGOS[id])
    }
  },
} satisfies Theme
