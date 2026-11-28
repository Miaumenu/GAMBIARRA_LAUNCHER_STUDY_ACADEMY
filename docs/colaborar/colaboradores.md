---
title: Colaboradores
---

<script setup>
import { data as colaboradores } from './colaboradores.data.js'
</script>

# Colaboradores

Esta lista é montada sozinha a partir da pasta `colaboradores/` do repositório, a cada atualização do site.

<div class="tbl"><table>
<thead><tr><th>Colaborador</th><th>Plataformas</th><th>Contribuições</th></tr></thead>
<tbody>
<tr v-for="c in colaboradores" :key="c.login">
<td><a :href="'https://github.com/' + c.login">{{ c.login }}</a></td>
<td>{{ c.pastas.length ? c.pastas.join(', ') : 'ainda sem pasta' }}</td>
<td class="n">{{ c.contribuicoes }}</td>
</tr>
</tbody>
</table></div>

Quer entrar? Veja [Como participar](/colaborar/).
