import DefaultTheme from 'vitepress/theme'
import { h } from 'vue'
import type { Theme } from 'vitepress'
import './custom.css'
import './icones.css'
import Selo from './components/Selo.vue'
import Meta from './components/Meta.vue'
import ListaPlacas from './components/ListaPlacas.vue'
import PaginaPlaca from './components/PaginaPlaca.vue'
import Reproducoes from './components/Reproducoes.vue'
import EstadoReceita from './components/EstadoReceita.vue'
import Matriz from './components/Matriz.vue'
import Pedidos from './components/Pedidos.vue'
import PainelInicio from './components/PainelInicio.vue'
import NativoPainel from './components/NativoPainel.vue'
import HeroNative from './components/HeroNative.vue'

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
  Layout: () => h(DefaultTheme.Layout, null, { 'home-hero-before': () => h(HeroNative), 'home-hero-after': () => h(PainelInicio) }),
  enhanceApp({ app, router }) {
    for (const [n, c] of Object.entries({ Selo, Meta, ListaPlacas, PaginaPlaca, Reproducoes, EstadoReceita, Matriz, Pedidos, NativoPainel })) app.component(n, c)
    if (typeof window === 'undefined') return
    const base = '/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/'
    const id = window.location.hash.slice(1)
    if ((window.location.pathname === base || window.location.pathname === base + 'index.html') && ANTIGOS[id]) {
      router.go(base + ANTIGOS[id])
    }
  },
} satisfies Theme
