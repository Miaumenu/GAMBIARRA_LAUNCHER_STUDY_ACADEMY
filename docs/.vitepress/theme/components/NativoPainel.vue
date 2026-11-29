<script setup>
import { withBase } from 'vitepress'
import { data } from '../nativo.data.js'
const ROT = { feito: 'Pronta', andamento: 'Em andamento', bloqueada: 'Bloqueada', 'a-fazer': 'A fazer' }
const cont = (e) => data.fatias.filter((f) => f.estado === e).length
const feitas = cont('feito')
const pct = Math.round((feitas / data.fatias.length) * 100)
const tipos = Object.entries(data.porTipo).sort((a, b) => b[1] - a[1])
const maxTipo = Math.max(...tipos.map((t) => t[1]), 1)
const paginas = [
  { t: 'Tudo que foi mapeado', d: 'Superfície D3D12.X, modelo de memória, os 3 remendos, shaders, formatos e ray tracing.', l: '/nativo/mapeado', i: 'camadas' },
  { t: 'O que falta mapear', d: 'Lista-mestra por fatia, com a forma de resolver cada item.', l: '/nativo/a-mapear', i: 'checklist' },
  { t: 'Diário da sessão', d: 'Da emulação à virada nativa, com o que foi descartado e as ferramentas criadas.', l: '/nativo/diario-sessao', i: 'livro' },
]
</script>

<template>
  <div class="nv">
    <div class="nv-resumo">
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

    <h2 id="fatias">Fatias</h2>
    <p class="nv-leg">Cada fatia tem um critério objetivo de "pronta quando" e um portão offline, validado sem abrir o jogo.</p>
    <ol class="nv-fatias">
      <li v-for="f in data.fatias" :key="f.id" :class="'e-' + f.estado">
        <span class="nv-id">{{ f.id }}</span>
        <div class="nv-corpo"><b>{{ f.nome }}</b><span>{{ f.detalhe }}</span></div>
        <span class="nv-estado">{{ ROT[f.estado] }}</span>
      </li>
    </ol>

    <h2 id="numeros">Em números</h2>
    <div class="nv-nums">
      <div v-for="n in data.numeros" :key="n.r" class="nv-num"><b>{{ n.v }}</b><span>{{ n.r }}</span></div>
    </div>

    <h2 id="faltam">O que falta: {{ data.faltam }} itens</h2>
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

    <h2 id="alvos">Alvo por placa</h2>
    <div class="tbl"><table>
      <thead><tr><th>Placa</th><th>Shaders</th><th>Ampliação</th><th>Ray tracing</th><th>VRAM</th></tr></thead>
      <tbody><tr v-for="a in data.alvos" :key="a.placa"><td><b>{{ a.placa }}</b></td><td>{{ a.shaders }}</td><td>{{ a.ampliacao }}</td><td>{{ a.rt }}</td><td>{{ a.vram }}</td></tr></tbody>
    </table></div>
    <p class="nv-leg">O mapeamento do Ghidra é o mesmo para qualquer placa, porque é o código do jogo. Muda só o alvo de geração e os limites de hardware.</p>

    <h2 id="paginas">Tudo sobre o Native</h2>
    <div class="nv-paginas">
      <a v-for="p in paginas" :key="p.l" :href="withBase(p.l)" class="nv-pag"><i class="i" :class="'i-' + p.i"></i><b>{{ p.t }}</b><span>{{ p.d }}</span></a>
    </div>
  </div>
</template>
