<script setup>
import { withBase } from 'vitepress'
import { data } from '../dados.data.js'
const TIPOS = {
  divergente: { i: 'alerta', n: 'Resultados opostos', d: 'Na mesma placa, uma pessoa conseguiu e outra não. Precisa de um terceiro teste.' },
  'confirmar-receita': { i: 'repetir', n: 'Receitas com 1 relato só', d: 'Funcionou numa máquina. Uma segunda pessoa confirmando muda o nível para Reproduzido.' },
  motor: { i: 'teste', n: 'Placas sem teste do GambiarraLauncher', d: 'Só há medições com o motor de referência.' },
  'confirmar-placa': { i: 'pessoas', n: 'Melhor resultado medido por uma pessoa só', d: 'Repita a melhor configuração da placa e envie o seu número.' },
  'sem-relato': { i: 'placa', n: 'Placas sem nenhum teste', d: 'Tem esta placa? Qualquer relatório já ajuda.' },
  antigo: { i: 'relogio', n: 'Testes antigos', d: 'Último teste há mais de 90 dias. Vale repetir com o fork atual.' },
  ficha: { i: 'lista', n: 'Placas sem ficha', d: 'Falta a ficha em dados/placas.json.' },
}
const grupos = Object.entries(TIPOS).map(([t, info]) => ({ t, ...info, itens: data.pedidos.filter((p) => p.tipo === t) })).filter((g) => g.itens.length)
const nome = (slug) => data.placas.find((p) => p.slug === slug)?.nome || slug
</script>
<template>
  <p v-if="!grupos.length">Nada pendente agora.</p>
  <section v-for="g in grupos" :key="g.t" class="pedido-grupo">
    <h2 :id="g.t"><i class="i" :class="'i-' + g.i"></i>{{ g.n }} <span class="qtd">{{ g.itens.length }}</span></h2>
    <p class="pedido-desc">{{ g.d }}</p>
    <ul class="pedidos">
      <li v-for="(i, k) in g.itens" :key="k"><a :href="withBase(i.link)">{{ i.texto }}</a>
        <span v-if="i.tipo === 'confirmar-receita' && i.placas.length" class="pedido-placas"> · falta em: {{ i.placas.map(nome).join(', ') }}</span>
      </li>
    </ul>
  </section>
</template>
