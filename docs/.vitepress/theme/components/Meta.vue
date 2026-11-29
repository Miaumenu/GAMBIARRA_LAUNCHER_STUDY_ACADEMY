<script setup>
// Barra de progresso até a meta de 30 fps reais.
const props = defineProps({ fps: Number, meta: { type: Number, default: 30 } })
const pct = () => Math.min(100, Math.round(((props.fps || 0) / props.meta) * 100))
</script>
<template>
  <div class="meta" :title="`${props.fps ?? '—'} de ${props.meta} fps reais`">
    <div class="meta-barra"><div class="meta-feito" :style="{ width: pct() + '%' }"></div></div>
    <span class="meta-txt">{{ props.fps != null ? pct() + '% da meta' : 'sem medição' }}</span>
  </div>
</template>
