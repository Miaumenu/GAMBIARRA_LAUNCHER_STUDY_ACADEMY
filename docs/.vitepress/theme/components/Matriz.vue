<script setup>
// Matriz receita × placa, montada sozinha.
import { withBase } from 'vitepress'
import { data } from '../dados.data.js'
const cel = (placa, rc) => {
  const r = placa.receitas.find((x) => x.id === rc.id)
  if (r.vale === false) return { t: 'não se aplica', c: 'na' }
  if (r.relatos.some((x) => x.resultado === 'ok')) return { t: '', c: 'ok' }
  if (r.relatos.some((x) => x.resultado === 'falhou')) return { t: '', c: 'falhou' }
  return { t: '', c: 'falta' }
}
</script>
<template>
  <div class="tbl"><table class="matriz">
    <thead><tr><th>Receita</th><th v-for="p in data.placas" :key="p.slug"><a :href="withBase('/placas/' + p.slug)">{{ p.nome.replace('GeForce ', '').replace('Radeon ', '') }}</a></th></tr></thead>
    <tbody>
      <tr v-for="rc in data.receitas" :key="rc.id">
        <td><a :href="withBase(rc.link)">{{ rc.id }} {{ rc.titulo }}</a></td>
        <td v-for="p in data.placas" :key="p.slug" :class="'m-' + cel(p, rc).c"><i v-if="cel(p, rc).c === 'ok'" class="i i-ok"></i><i v-else-if="cel(p, rc).c === 'falhou'" class="i i-nao"></i><i v-else-if="cel(p, rc).c === 'falta'" class="i i-traco"></i><span v-else>{{ cel(p, rc).t }}</span></td>
      </tr>
    </tbody>
  </table></div>
  <p class="legenda"><i class="i i-ok"></i> funcionou · <i class="i i-nao"></i> não funcionou · <i class="i i-traco"></i> ainda ninguém testou · "não se aplica" vem da ficha da placa.</p>
</template>
