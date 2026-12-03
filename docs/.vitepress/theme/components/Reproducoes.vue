<script setup>
// Reproduções de uma receita, montadas sozinhas (estudo + relatórios com "receita: R-00X").
import { withBase } from 'vitepress'
import { data } from '../dados.data.js'
import Selo from './Selo.vue'
const props = defineProps({ id: String })
const r = data.receitas.find((x) => x.id === props.id)
const nome = (slug) => data.placas.find((p) => p.slug === slug)?.nome || slug
const lnk = (u) => (u && u.startsWith('/') ? withBase(u) : u)
</script>
<template>
  <div v-if="r">
    <p class="rep-resumo"><Selo :nivel="r.confianca" :antigo="r.antigo" /><span>{{ r.pessoas }} pessoa(s)</span><span>vale para: {{ r.nota }}</span></p>
    <div class="tbl"><table>
      <thead><tr><th>Quem</th><th>Placa</th><th>Data</th><th>Resultado</th></tr></thead>
      <tbody>
        <tr v-for="(x, i) in r.relatos" :key="i">
          <td><a :href="lnk(x.url)">{{ x.quem }}</a></td>
          <td><a :href="withBase('/placas/' + x.placa)">{{ nome(x.placa) }}</a></td>
          <td>{{ x.data }}</td>
          <td><span v-if="x.resultado === 'ok'"><i class="i i-ok"></i> funcionou</span><span v-else><i class="i i-nao"></i> não funcionou</span></td>
        </tr>
      </tbody>
    </table></div>
    <p v-if="r.placas_sem_teste.length" class="falta">Falta testar em: <template v-for="(s, i) in r.placas_sem_teste" :key="s"><a :href="withBase('/placas/' + s)">{{ nome(s) }}</a><span v-if="i < r.placas_sem_teste.length - 1">, </span></template>. Reproduziu? Ponha <code>receita: {{ r.id }}</code> no cabeçalho do seu relatório.</p>
  </div>
</template>
