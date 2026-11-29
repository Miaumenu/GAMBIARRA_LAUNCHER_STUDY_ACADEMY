<script setup>
import { data } from '../dados.data.js'
import { withBase } from 'vitepress'
import { NOME_PLATAFORMA, PLATAFORMAS } from '../../../../scripts/constantes.mjs'
import Selo from './Selo.vue'
import Meta from './Meta.vue'
const grupos = PLATAFORMAS.map((p) => ({ p, placas: data.placas.filter((x) => x.plataforma === p) }))
</script>
<template>
  <section v-for="g in grupos" :key="g.p" class="grupo-placas">
    <h2 :id="g.p" class="faixa-plat" :class="'plat-' + g.p">{{ NOME_PLATAFORMA[g.p] }}</h2>
    <p v-if="!g.placas.length" class="vazio">Ninguém enviou relatório numa placa {{ NOME_PLATAFORMA[g.p] }} ainda. Seja o primeiro: crie <code>colaboradores/{{ g.p }}/&lt;placa&gt;/&lt;seu-login&gt;/</code>.</p>
    <div class="placas">
      <a v-for="p in g.placas" :key="p.slug" class="placa" :class="'plat-' + g.p" :href="withBase('/placas/' + p.slug)">
        <div class="placa-topo">
          <strong>{{ p.nome }}</strong>
          <span v-if="p.ficha" class="faixa">{{ p.ficha.faixa }}</span>
        </div>
        <div class="placa-sub">{{ p.ficha ? p.ficha.arquitetura + ' · ' + p.ficha.vram : 'ficha pendente' }}</div>
        <div class="placa-num">
          <span class="grande">{{ p.melhor ? p.melhor.fps_real : '—' }}</span><span class="un">fps reais</span>
          <span v-if="p.melhor && p.melhor.fps_exibido && p.melhor.fps_exibido !== p.melhor.fps_real" class="exib">{{ p.melhor.fps_exibido }} exibidos</span>
        </div>
        <Meta :fps="p.melhor ? p.melhor.fps_real : null" :meta="data.meta_fps" />
        <div class="placa-rodape">
          <Selo :nivel="p.confianca" :antigo="p.antigo" />
          <span>{{ p.autores.length }} pessoa(s) · {{ p.relatorios.length }} relato(s)</span>
        </div>
        <div v-if="p.melhor" class="placa-motor">{{ p.melhor.motor }}</div>
      </a>
    </div>
  </section>
</template>
