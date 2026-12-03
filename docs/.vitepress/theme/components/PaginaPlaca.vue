<script setup>
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import { data } from '../dados.data.js'
import { NOME_PLATAFORMA } from '../../../../scripts/constantes.mjs'
import Selo from './Selo.vue'
import Meta from './Meta.vue'

const { params } = useData()
const p = computed(() => data.placas.find((x) => x.slug === params.value.placa))
const sim = (v) => (v === true ? 'sim' : v === false ? 'não' : '?')
const valem = computed(() => p.value.receitas.filter((r) => r.vale !== false))
const naoValem = computed(() => p.value.receitas.filter((r) => r.vale === false))
const icone = (r) => (r.relatos.some((x) => x.resultado === 'ok') ? 'i-ok' : r.relatos.some((x) => x.resultado === 'falhou') ? 'i-nao' : 'i-traco')
const outros = computed(() => data.placas.filter((x) => x.slug !== p.value.slug && x.ficha && p.value.ficha && x.ficha.mesh === p.value.ficha.mesh && x.ficha.onda === p.value.ficha.onda))
const lnk = (u) => (u && u.startsWith('/') ? withBase(u) : u)
</script>

<template>
  <div v-if="p" class="pg-placa">
    <p class="pg-plat" :class="'plat-' + p.plataforma">{{ NOME_PLATAFORMA[p.plataforma] || '?' }} <span v-if="p.ficha">· {{ p.ficha.arquitetura }}</span></p>
    <h1>{{ p.nome }}</h1>
    <p class="pg-lead">Tudo o que <b>todas as pessoas</b> com esta placa já testaram, juntado sozinho a partir das pastas <code>colaboradores/{{ p.plataforma }}/{{ p.slug }}/*/</code>. Ninguém é dono desta página: cada relatório novo entra aqui no próximo build.</p>

    <div class="pg-stats">
      <div class="pg-stat"><div class="k">Melhor resultado</div><div class="v">{{ p.melhor ? p.melhor.fps_real : '—' }} <small>fps reais</small></div><div class="d" v-if="p.melhor && p.melhor.fps_exibido && p.melhor.fps_exibido !== p.melhor.fps_real">{{ p.melhor.fps_exibido }} exibidos (frame gen)</div><div class="d" v-else>&nbsp;</div></div>
      <div class="pg-stat"><div class="k">Confiança</div><div class="v sm"><Selo :nivel="p.confianca" :antigo="p.antigo" /></div><div class="d">{{ p.autores.length }} pessoa(s), {{ p.relatorios.length }} relato(s)</div></div>
      <div class="pg-stat"><div class="k">Motor</div><div class="v sm">{{ p.motores.join(' + ') || '—' }}</div><div class="d">último teste: {{ p.ultimo || '—' }}</div></div>
      <div class="pg-stat"><div class="k">Meta 30 fps</div><div class="v sm"><Meta :fps="p.melhor ? p.melhor.fps_real : null" :meta="data.meta_fps" /></div><div class="d">fps reais, sem contar frame gen</div></div>
    </div>

    <h2 id="ficha">Ficha da placa</h2>
    <div v-if="p.ficha" class="chips">
      <span class="chip" :class="p.ficha.mesh ? 'chip-ok' : 'chip-nao'"><i class="i" :class="p.ficha.mesh ? 'i-ok' : 'i-nao'"></i>Mesh shaders: {{ sim(p.ficha.mesh) }}</span>
      <span class="chip"><i class="i i-camadas"></i>Onda: {{ p.ficha.onda }}</span>
      <span class="chip"><i class="i i-placa"></i>VRAM: {{ p.ficha.vram }}</span>
      <span class="chip" :class="p.ficha.rebar ? 'chip-ok' : 'chip-nao'"><i class="i" :class="p.ficha.rebar ? 'i-ok' : 'i-nao'"></i>ReBAR: {{ sim(p.ficha.rebar) }}</span>
      <span class="chip"><i class="i i-grafico"></i>Frame gen: {{ p.ficha.frame_gen }}</span>
      <span class="chip"><i class="i i-medidor"></i>Faixa: {{ p.ficha.faixa }}</span>
    </div>
    <p v-else class="aviso-ficha">Esta placa ainda não tem ficha. Acrescente-a em <code>dados/placas.json</code> para o site saber quais receitas valem para ela.</p>
    <p v-if="outros.length" class="parecidas">Placas com as mesmas capacidades (o que vale para elas tende a valer aqui):
      <template v-for="(o, i) in outros" :key="o.slug"><a :href="withBase('/placas/' + o.slug)">{{ o.nome }}</a><span v-if="i < outros.length - 1">, </span></template>
    </p>

    <h2 id="melhor">Melhor configuração conhecida</h2>
    <div v-if="p.melhor" class="melhor">
      <p><b><a :href="lnk(p.melhor.url)">{{ p.melhor.titulo }}</a></b><br>
      {{ p.melhor.autor }} · {{ p.melhor.data }} · {{ p.melhor.motor }}<span v-if="p.melhor.fork && !p.melhor.estudo"> ({{ p.melhor.fork }})</span></p>
      <p v-if="p.melhor.repetir"><b>O que dá para repetir:</b> {{ p.melhor.repetir }}</p>
    </div>
    <p v-else>Ainda sem resultado de fps nesta placa.</p>

    <h2 id="receitas">Receitas para esta placa</h2>
    <div class="tbl"><table>
      <thead><tr><th>Receita</th><th>Vale aqui?</th><th>Testada nesta placa</th></tr></thead>
      <tbody>
        <tr v-for="r in valem" :key="r.id">
          <td><a :href="withBase(r.link)">{{ r.id }} {{ r.titulo }}</a></td>
          <td>{{ r.vale === null ? '? (sem ficha)' : r.nota }}</td>
          <td><i class="i" :class="icone(r)"></i> <span v-if="!r.relatos.length" class="falta">falta testar</span><span v-else>{{ r.relatos.map((x) => x.quem).join(', ') }}</span></td>
        </tr>
      </tbody>
    </table></div>
    <p v-if="naoValem.length" class="nao-valem">Não se aplicam a esta placa: <template v-for="(r, i) in naoValem" :key="r.id"><a :href="withBase(r.link)">{{ r.id }}</a> ({{ r.nota }})<span v-if="i < naoValem.length - 1">, </span></template>.</p>

    <h2 id="relatos">Todos os relatos</h2>
    <div class="tbl"><table>
      <thead><tr><th>Data</th><th>Quem</th><th>Teste</th><th>Motor</th><th class="n">fps reais</th><th class="n">exibidos</th><th>Estado</th></tr></thead>
      <tbody>
        <tr v-for="r in p.relatorios" :key="r.id" :class="{ antigo: r.antigo }">
          <td class="data">{{ r.data }}</td>
          <td><a v-if="!r.estudo" :href="'https://github.com/' + r.autor">{{ r.autor }}</a><span v-else>{{ r.autor }}</span></td>
          <td><a :href="lnk(r.url)">{{ r.titulo }}</a></td>
          <td>{{ r.motor }}</td>
          <td class="n">{{ r.fps_real ?? '—' }}</td>
          <td class="n">{{ r.fps_exibido ?? '—' }}</td>
          <td><span class="est" :class="'est-' + r.resultado">{{ r.estado }}</span></td>
        </tr>
      </tbody>
    </table></div>
    <p class="rodape-placa">Testou nesta placa? Crie <code>colaboradores/{{ p.plataforma }}/{{ p.slug }}/&lt;seu-login&gt;/AAAA-MM-DD_HHMM_nome-curto.md</code> seguindo as <a :href="withBase('/colaborar/regras')">regras</a>.</p>
  </div>
</template>
