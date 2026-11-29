---
aside: false
title: Tela cinza
---

# Tela cinza

::: warning Ainda sem relatório medido
Ninguém enviou, até agora, um relatório com tela cinza medida. As causas abaixo são **suposições** tiradas do que já sabemos sobre a tela preta e a tela branca. Se isso acontecer com você, o seu relatório é o primeiro: veja [o que coletar](#o-que-coletar).
:::

Tela cinza é diferente de tela preta: a imagem existe, mas sem contraste, sem cor ou parada. Primeiro descubra **qual** cinza é.

## Qual é o seu cinza

| Como está a tela | Provável causa | Nível | O que fazer |
|---|---|---|---|
| Imagem do jogo visível, mas **apagada, lavada, sem contraste** | Fator de lux forçado com um valor fixo (`GAMBIARRA_FORCE_LUX`). Ele substitui o brilho que o jogo calcularia a cada quadro | <span class="ev s">Suposição</span> | Tirar `GAMBIARRA_FORCE_LUX`. Ele é só diagnóstico da [cena preta](./tela-preta#a-cena-preta-no-jogo-a-mais-comum) |
| Janela **parada e esbranquiçada**, e o Windows diz "Não respondendo" | Um quadro demorou mais de 5 s e o Windows pôs a janela "fantasma" por cima | <span class="ev m">Medido</span> (na versão branca) | Perfil low ([R-005](/funciona/r-005-perfil-low)), que desliga o fantasma e encurta os quadros |
| **Áreas grandes de cinza liso**, sem detalhe, em partes da cena | Passes trocados por saída neutra (`GAMBIARRA_NEUTRAL_PASSES`) | <span class="ev s">Suposição</span> | Tirar `GAMBIARRA_NEUTRAL_PASSES` depois do diagnóstico |
| Tudo cinza **logo ao abrir**, antes de qualquer imagem do jogo | A janela abriu, mas o primeiro quadro não chegou | <span class="ev s">Suposição</span> | Ver as linhas de tela preta "nada é desenhado" ([Tela preta](./tela-preta)) |

## O que coletar

1. **Uma captura de tela** do cinza.
2. **Em que momento** aparece: abertura, Termos, carregamento, jogo ou cutscene.
3. **As variáveis ligadas**: em especial `GAMBIARRA_FORCE_LUX`, `GAMBIARRA_NEUTRAL_PASSES` e `GAMBIARRA_SKIP_PASSES`.
4. Se for no jogo, um CSV do light probe:
   ```powershell
   $env:GAMBIARRA_LIGHT_PROBE = "C:\caminho\lux.csv"
   ```
   Se a coluna `lux` variar e for maior que 0, o problema não é o mesmo da cena preta.
5. As últimas linhas do log, sanitizadas ([R9](/colaborar/regras)).

Envie como relatório na sua pasta (`colaboradores/<plataforma>/<placa>/<seu-login>/`). Com o primeiro caso medido, esta página troca as suposições pelo que foi visto.
