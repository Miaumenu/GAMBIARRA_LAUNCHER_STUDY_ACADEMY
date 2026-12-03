---
title: Colaboradores
aside: false
---

<script setup>
import { data as pessoas } from './colaboradores.data.js'
import { withBase } from 'vitepress'
const total = pessoas.length
const comRelato = pessoas.filter((p) => p.relatorios).length
</script>

# Colaboradores

{{ total }} pessoas já estão no projeto e {{ comRelato }} enviaram relatório. Para cada uma, abaixo, está o que dá para contribuir com a placa que tem. As sugestões vêm de duas fontes: o que o site vê que falta (receitas sem teste, motor, primeiro relatório) e ideias escritas para cada pessoa em `dados/pessoas.json`.

Quer entrar? Veja [Como participar](/colaborar/) e as [Regras](/colaborar/regras).

<div class="pessoas">
<article v-for="p in pessoas" :key="p.login" class="pessoa">
  <header class="pessoa-topo">
    <a class="pessoa-nome" :href="p.url">{{ p.login }}</a>
    <span class="pessoa-estado" :class="{ ok: p.relatorios }">{{ p.relatorios ? p.relatorios + ' relatório(s)' : p.pasta }}</span>
  </header>

  <div v-for="c in p.placas" :key="c.slug" class="pessoa-placa">
    <div class="pessoa-placa-topo">
      <a :href="withBase('/placas/' + c.slug)"><b>{{ c.nome }}</b></a>
      <span v-if="c.ficha" class="faixa">{{ c.ficha.faixa }}</span>
    </div>
    <p class="pessoa-ficha" v-if="c.ficha">{{ c.ficha.arquitetura }} · {{ c.ficha.vram }} · {{ c.ficha.mesh ? 'com' : 'sem' }} mesh shaders · onda {{ c.ficha.onda }}</p>
    <p class="pessoa-mesma" v-if="c.mesma.length">Mesma placa: {{ c.mesma.join(', ') }}. Os resultados se somam na página da placa.</p>
  </div>

  <div v-if="p.ideias.length || p.placas.some((c) => c.auto.length) || p.geral.length" class="pessoa-pode">
    <h4><i class="i i-lista"></i>O que pode contribuir</h4>
    <ul>
      <li v-for="(t, i) in p.ideias" :key="'i' + i">{{ t }}</li>
      <template v-for="c in p.placas" :key="c.slug"><li v-for="(t, i) in c.auto" :key="c.slug + i" class="auto">{{ t }}</li></template>
      <li v-for="(t, i) in p.geral" :key="'g' + i">{{ t }}</li>
    </ul>
  </div>
</article>
</div>
