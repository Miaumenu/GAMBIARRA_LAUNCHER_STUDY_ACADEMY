<script setup>
// Selo de confiança (ponto colorido + nome) e marca de "antigo".
import { CONFIANCA } from '../../../../scripts/constantes.mjs'
const props = defineProps({ nivel: String, antigo: Boolean })
</script>
<template>
  <span v-if="props.nivel && CONFIANCA[props.nivel]" class="selo" :class="'selo-' + props.nivel" :title="CONFIANCA[props.nivel].dica"><span class="selo-ponto"></span>{{ CONFIANCA[props.nivel].nome }}</span>
  <span v-if="props.antigo" class="selo selo-antigo" title="Último teste há mais de 90 dias"><i class="i i-relogio"></i>Antigo</span>
</template>
