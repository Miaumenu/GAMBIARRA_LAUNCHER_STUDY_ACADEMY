<script setup>
import { withBase } from 'vitepress'
import { data } from '../nativo.data.js'
const props = defineProps({ secao: { type: String, default: 'tudo' } })
const ve = (...n) => props.secao === 'tudo' || n.includes(props.secao)
const ROT = { feito: 'Pronta', andamento: 'Em andamento', bloqueada: 'Bloqueada', 'a-fazer': 'A fazer' }
const cont = (e) => data.fatias.filter((f) => f.estado === e).length
const feitas = cont('feito')
const pct = Math.round((feitas / data.fatias.length) * 100)
const tipos = Object.entries(data.porTipo).sort((a, b) => b[1] - a[1])
const maxTipo = Math.max(...tipos.map((t) => t[1]), 1)
const paginas = [
  { t: 'Por que nativo', d: 'Emulação e nativo lado a lado: memória, listas, cercas e shaders.', l: '/nativo/por-que', i: 'balanca' },
  { t: 'Arquitetura', d: 'Superfície D3D12.X, memória, os 3 remendos, shaders, formatos e ray tracing.', l: '/nativo/mapeado', i: 'camadas' },
  { t: 'Decisões e auditorias', d: 'As 12 decisões de arquitetura e o processo que garante a regra do zero.', l: '/nativo/decisoes', i: 'escudo' },
  { t: 'Resultados medidos', d: '5,5 a 7,4 vezes menos tempo de GPU e 6,5 vezes menos listas por quadro.', l: '/nativo/resultados', i: 'grafico' },
  { t: 'Roteiro e fatias', d: 'As 8 fatias, o estado de cada uma e o que já foi entregue.', l: '/nativo/roteiro', i: 'checklist' },
  { t: 'Pendências', d: 'Lista-mestra do que falta mapear, com a forma de resolver cada item.', l: '/nativo/a-mapear', i: 'lista' },
  { t: 'Alvo por placa', d: 'O plano da RTX e o ajuste para a RX 550.', l: '/nativo/alvos', i: 'placa' },
  { t: 'Estado e bloqueio', d: 'Onde estamos e o que impede o próximo passo.', l: '/nativo/estado', i: 'alerta' },
  { t: 'Diário da sessão', d: 'Da emulação à virada nativa, com o que foi descartado.', l: '/nativo/diario-sessao', i: 'livro' },
]
</script>

<template>
  <div class="nv">
    <div v-if="ve('resumo')" class="nv-resumo">
      <div class="nv-prog">
        <div class="nv-prog-num"><b>{{ feitas }}</b><span>de {{ data.fatias.length }} fatias prontas</span></div>
        <div class="nv-barra"><div class="nv-barra-feito" :style="{ width: pct + '%' }"></div></div>
        <p class="nv-marco"><i class="i i-ok"></i>{{ data.marco }}</p>
      </div>
      <div class="nv-bloq">
        <p class="nv-bloq-t"><i class="i i-alerta"></i>Bloqueio atual</p>
        <p>{{ data.bloqueio }}</p>
        <a :href="withBase('/nativo/a-mapear#_0-bloqueio-atual')">Ver o que falta para destravar</a>
      </div>
    </div>

    <template v-if="ve('fatias')"><p class="nv-leg">Cada fatia tem um critério objetivo de "pronta quando" e um portão offline, validado sem abrir o jogo.</p>
    <ol class="nv-fatias">
      <li v-for="f in data.fatias" :key="f.id" :class="'e-' + f.estado">
        <span class="nv-id">{{ f.id }}</span>
        <div class="nv-corpo"><b>{{ f.nome }}</b><span>{{ f.detalhe }}</span></div>
        <span class="nv-estado">{{ ROT[f.estado] }}</span>
      </li>
    </ol></template>

    <div v-if="ve('numeros')" class="nv-nums">
      <div v-for="n in data.numeros" :key="n.r" class="nv-num"><b>{{ n.v }}</b><span>{{ n.r }}</span></div>
    </div>

    <template v-if="ve('faltam')"><h2 id="faltam">O que falta: {{ data.faltam }} itens</h2>
    <div class="nv-falta">
      <div>
        <h3>Por fatia</h3>
        <ul class="nv-lista"><li v-for="s in data.secoes" :key="s.titulo"><span>{{ s.titulo }}</span><b>{{ s.total }}</b></li></ul>
      </div>
      <div>
        <h3>Como se resolve</h3>
        <ul class="nv-lista nv-tipos"><li v-for="[k, v] in tipos" :key="k"><span>{{ k }}</span><i class="nv-t"><i :style="{ width: (v / maxTipo) * 100 + '%' }"></i></i><b>{{ v }}</b></li></ul>
      </div>
    </div>

    </template>

    <template v-if="ve('alvos')"><div class="tbl"><table>
      <thead><tr><th>Placa</th><th>Shaders</th><th>Ampliação</th><th>Ray tracing</th><th>VRAM</th></tr></thead>
      <tbody><tr v-for="a in data.alvos" :key="a.placa"><td><b>{{ a.placa }}</b></td><td>{{ a.shaders }}</td><td>{{ a.ampliacao }}</td><td>{{ a.rt }}</td><td>{{ a.vram }}</td></tr></tbody>
    </table></div>
    <p class="nv-leg">O mapeamento do Ghidra é o mesmo para qualquer placa, porque é o código do jogo. Muda só o alvo de geração e os limites de hardware.</p></template>

    <div v-if="ve('paginas')" class="nv-paginas">
      <a v-for="p in paginas" :key="p.l" :href="withBase(p.l)" class="nv-pag"><i class="i" :class="'i-' + p.i"></i><b>{{ p.t }}</b><span>{{ p.d }}</span></a>
    </div>
  </div>
</template>
