<script setup>
// Abertura da página inicial: o foco do projeto é o Native (portar, não emular).
import { withBase } from 'vitepress'
import { data } from '../nativo.data.js'
const feitas = data.fatias.filter((f) => f.estado === 'feito').length
const total = data.fatias.length
const pct = Math.round((feitas / total) * 100)
const atual = data.fatias.find((f) => f.estado === 'bloqueada') || data.fatias.find((f) => f.estado === 'andamento')
</script>

<template>
  <section class="hn">
    <div class="hn-in">
      <p class="hn-rotulo">GambiarraLauncher · Study Academy</p>
      <h1 class="hn-titulo"><span class="hn-grad">Nativo.</span> Não emulado.</h1>
      <p class="hn-sub">O foco do projeto é rodar um título de Xbox Series como um <b>jogo de PC de verdade</b>: o código do jogo roda direto e as APIs do console são trocadas por um motor D3D12 de PC. Sem fingir ser o hardware do console.</p>
      <div class="hn-acoes">
        <a class="hn-btn hn-primario" :href="withBase('/nativo/')">Entrar no Native <i class="i i-seta"></i></a>
        <a class="hn-btn" :href="withBase('/placas/')">Ver as placas</a>
        <a class="hn-btn" :href="withBase('/colaborar/')">Como colaborar</a>
      </div>

      <div class="hn-comp">
        <div class="hn-lane hn-antes">
          <p class="hn-lane-t"><span>Antes</span>Emulação</p>
          <div class="hn-fluxo">
            <div class="hn-no">Jogo<small>x86-64</small></div><i class="i i-seta"></i>
            <div class="hn-no hn-meio">Camada de tradução<small>copia memória RAM e VRAM, traduz shaders, emula 64 faixas</small></div><i class="i i-seta"></i>
            <div class="hn-no">GPU</div>
          </div>
          <p class="hn-res">Quadros de 5 a 7 s e cerca de 1 fps na RX 550.</p>
        </div>
        <div class="hn-lane hn-agora">
          <p class="hn-lane-t"><span>Agora</span>Nativo</p>
          <div class="hn-fluxo">
            <div class="hn-no">Jogo<small>x86-64, direto</small></div><i class="i i-seta"></i>
            <div class="hn-no hn-meio">3 remendos + motor D3D12<small>recursos na VRAM, cerca do Windows, shaders do zero</small></div><i class="i i-seta"></i>
            <div class="hn-no">GPU</div>
          </div>
          <p class="hn-res">Primeira imagem real do jogo: "SELETOR DE CONTA".</p>
        </div>
      </div>

      <a class="hn-status" :href="withBase('/nativo/roteiro')">
        <div class="hn-prog">
          <b>{{ feitas }}<small>/{{ total }}</small></b>
          <span>fatias prontas</span>
        </div>
        <div class="hn-barra"><div :style="{ width: pct + '%' }"></div></div>
        <div class="hn-atual" v-if="atual"><i class="i i-alerta"></i><span>Agora: fatia {{ atual.id }}, {{ atual.nome }}. {{ atual.estado === 'bloqueada' ? 'Bloqueada.' : 'Em andamento.' }}</span></div>
        <span class="hn-ver">Ver o roteiro <i class="i i-seta"></i></span>
      </a>
    </div>
  </section>
</template>
