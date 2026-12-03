<script setup>
import { data } from '../dados.data.js'
import Selo from './Selo.vue'
const props = defineProps({ id: String })
const r = data.receitas.find((x) => x.id === props.id)
</script>
<template><span v-if="r"><Selo :nivel="r.confianca" :antigo="r.antigo" /></span></template>
