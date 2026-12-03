<script setup>
// Painel da página inicial: cada placa, o progresso até 30 fps reais e o essencial.
import { withBase } from 'vitepress'
import { data } from '../dados.data.js'
import { NOME_PLATAFORMA } from '../../../../scripts/constantes.mjs'
import Selo from './Selo.vue'

const META = data.meta_fps
const placas = [...data.placas].sort((a, b) => (b.melhor?.fps_real ?? -1) - (a.melhor?.fps_real ?? -1))
const reais = data.relatorios.filter((r) => !r.estudo)
const pessoas = new Set(reais.map((r) => r.autor)).size
const testadas = data.placas.filter((p) => p.relatorios.length).length
const lider = placas[0]?.melhor ? placas[0] : null
const pct = (v) => Math.min(100, ((v || 0) / META) * 100)
const marcos = [10, 20, 30]
const fmt = (v) => (v == null ? '—' : String(v).replace('.', ','))
const ultima = data.relatorios.map((r) => r.data).sort().pop()
</script>

<template>
  <section class="painel">
    <div class="painel-cab">
      <div>
        <p class="painel-rotulo"><span class="ao-vivo"></span>Medições por placa</p>
        <h2 class="painel-titulo">Onde cada placa está hoje, rumo aos {{ META }} fps</h2>
        <p class="painel-sub">Quadros <b>reais</b> por segundo, sem contar frame generation. Hoje os números vêm da emulação e do motor de referência: o Native ainda não chegou ao jogo rodando. Cada número vem de um relatório enviado por um colaborador.</p>
      </div>
      <a class="painel-link" :href="withBase('/placas/')">Ver todas as placas <i class="i i-seta"></i></a>
    </div>

    <div class="kpis">
      <div class="kpi"><i class="i i-placa"></i><div><b>{{ testadas }}</b><span>placas testadas</span></div></div>
      <div class="kpi"><i class="i i-pessoas"></i><div><b>{{ pessoas }}</b><span>{{ pessoas === 1 ? 'colaborador com relatório' : 'colaboradores com relatório' }}</span></div></div>
      <div class="kpi"><i class="i i-arquivo"></i><div><b>{{ reais.length }}</b><span>relatórios enviados</span></div></div>
      <div class="kpi"><i class="i i-medidor"></i><div><b>{{ lider ? fmt(lider.melhor.fps_real) : '—' }}</b><span>melhor fps real{{ lider ? ' · ' + lider.nome.replace('GeForce ', '').replace('Radeon ', '') : '' }}</span></div></div>
    </div>

    <div class="cards-placa">
      <a v-for="p in placas" :key="p.slug" class="cp" :class="['plat-' + p.plataforma, { vazia: !p.melhor }]" :href="withBase('/placas/' + p.slug)">
        <div class="cp-topo">
          <span class="cp-plat">{{ NOME_PLATAFORMA[p.plataforma] }}<template v-if="p.ficha"> · {{ p.ficha.arquitetura }}</template></span>
          <span v-if="p.ficha" class="faixa">{{ p.ficha.faixa }}</span>
        </div>
        <h3 class="cp-nome">{{ p.nome }}</h3>
        <p class="cp-ficha" v-if="p.ficha">{{ p.ficha.vram }} · {{ p.ficha.mesh ? 'com' : 'sem' }} mesh shaders</p>

        <div class="cp-num">
          <span class="cp-fps">{{ fmt(p.melhor?.fps_real) }}</span>
          <span class="cp-de">/ {{ META }} fps reais</span>
        </div>

        <div class="trilho" :aria-label="`${fmt(p.melhor?.fps_real)} de ${META} fps`">
          <div class="trilho-feito" :style="{ width: pct(p.melhor?.fps_real) + '%' }"></div>
          <span v-for="m in marcos" :key="m" class="marco" :class="{ passou: (p.melhor?.fps_real || 0) >= m }" :style="{ left: (m / META) * 100 + '%' }"></span>
        </div>
        <div class="marcos-txt"><span v-for="m in marcos" :key="m" :style="{ left: (m / META) * 100 + '%' }">{{ m }}</span></div>

        <dl class="cp-fatos">
          <div><dt>Frame gen</dt><dd>{{ p.melhor?.fps_exibido && p.melhor.fps_exibido !== p.melhor.fps_real ? fmt(p.melhor.fps_exibido) + ' fps' : '—' }}</dd></div>
          <div><dt>Pessoas</dt><dd>{{ p.autores.length }}</dd></div>
          <div><dt>Motor</dt><dd>{{ p.melhor ? (p.melhor.motor === 'GambiarraLauncher' ? 'Gambiarra' : 'Referência') : '—' }}</dd></div>
        </dl>

        <div class="cp-rodape">
          <Selo :nivel="p.confianca" :antigo="p.antigo" />
          <span class="cp-ver">{{ p.melhor ? 'Ver detalhes' : 'Testar esta placa' }} <i class="i i-seta"></i></span>
        </div>
      </a>
    </div>
    <p class="painel-nota">Última medição: {{ ultima }}. "Referência" = medido com o motor de referência (VIctory/AconteseNvidia); "Gambiarra" = medido com o GambiarraLauncher.</p>
  </section>
</template>
