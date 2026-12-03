---
aside: false
title: Tela preta
---

# Tela preta

Para entender o problema com animações e o plano de trabalho, abra o [guia visual da tela preta](/tela-preta/).

"Tela preta" tem várias causas diferentes, e cada uma tem um sinal próprio. Siga a tabela abaixo de cima para baixo: ache o momento em que a tela fica preta e confira o sinal no log ou na tela.

| Quando fica preta | Sinal | Causa | O que fazer |
|---|---|---|---|
| Logo no começo, nos vídeos de abertura | Vídeos não aparecem; o jogo segue sem eles | Stub do Bink respondendo "sem vídeo" | Usar a DLL real `Bink2Scarlett.dll` ([R-002](/funciona/r-002-dlls-reais)) |
| A janela abre, mas nada é desenhado, nem a arte de carregamento | Log com `drawn=0` e `dispatched=0` em todos os quadros; `Unsupported bit-flag set (root signature flags c00)` | Runtime do Windows 10 sem Shader Model 6.6 | Agility SDK ([R-001](/funciona/r-001-agility-sdk)) |
| A abertura aparece, mas o mundo 3D não | Poucos draws por quadro (~280) e GPU quase parada, em placa sem mesh shaders | Mesh shaders não executados | Emulação de mesh ([R-003](/funciona/r-003-emulacao-mesh)) |
| Na tela de **Brilho**, antes do jogo | Tela escura com o ajuste de brilho | **Normal**: a tela é escura de propósito | Confirmar e seguir |
| Numa tela de carregamento escura, parada | Fica perto do quadro ~2.048 e não sai | Instabilidade conhecida em placa fraca; com saves antigos (`SARC0015 v32`) também travou | Fechar e tentar de novo; trocar o save; ver [telas de abertura](/estudos/cache-fsr-abertura#_4-11-fluxo-de-abertura-e-a-tela-de-termos) |
| **No jogo ou numa cutscene**: áudio e HUD funcionam, a imagem fica preta | `GAMBIARRA_LIGHT_PROBE` mostra `lux = 0,00000` com `avg_lum`, `exp` e `lux_in` normais | O programa `ComputeLuxCompressionInfo` emite fator de lux zero porque a entrada dele está ligada como buffer cru em vez de textura | Ver abaixo |
| Partes da cena pretas (texturas, objetos) | Avisos de slot nulo no log; heap de vistas maior que 1.000.000 | Descritores lendo slot vazio | Ver [Hipóteses](/estudos/hipoteses) (H11) |
| Cutscenes pretas no motor de referência | `VICTORY_WC_NO_BACK` ligado sem tamanho mínimo | Cópia de volta desligada demais | Não usar `VICTORY_WC_NO_BACK` sem tamanho mínimo |

## A cena preta no jogo (a mais comum)

É a tela preta que aparece depois de passar das telas de abertura: o jogo roda, o som e o HUD funcionam, mas a imagem do mundo fica preta.

**Não é falta de luz nem exposição.** A luz chega certa ao programa de iluminação; quem zera a imagem é um multiplicador aplicado depois. Por isso `GAMBIARRA_CLAMP_EXPOSURE` e `GAMBIARRA_AMBIENT=0` não mudam nada.

### Como confirmar que é este caso

```powershell
$env:GAMBIARRA_LIGHT_PROBE = "C:\caminho\lux.csv"
```

Rode até a cena preta e abra o CSV. É este caso se a coluna `lux` estiver em `0` enquanto `avg_lum`, `exp` e `lux_in` têm valores normais. Detalhes em [R-006](/funciona/r-006-light-probe).

### Para ver a imagem enquanto não há cura (paliativo)

```powershell
$env:GAMBIARRA_FORCE_LUX = "0.05"
```

Força um fator de luz fixo. Serve para testar o resto (gameplay, fps, memória), mas **não é a correção**: um fator fixo acerta uma cena e erra outras. Com `1.0` a imagem fica branca; ajuste entre `0.02` e `0.2` até a cena ficar legível.

### A correção de verdade

Ligar a entrada do `ComputeLuxCompressionInfo` como **textura** (hoje é buffer cru). Aí o próprio jogo calcula o fator certo a cada quadro. Ainda em aberto. O diagnóstico completo está em [Cena preta e fator de lux](/estudos/cena-preta).

## Tela branca, não preta

Se a janela fica **branca** e o Windows diz "não está respondendo", não é problema de imagem: um quadro demorou mais de 5 s e o Windows trocou a janela por um "fantasma". O GambiarraLauncher já desliga isso (`DisableProcessWindowsGhosting`, [R-005](/funciona/r-005-perfil-low)). Se ainda acontecer, a versão é antiga.

## Ajude a completar esta página

Viu uma tela preta que não está aqui? Registre na sua pasta de colaborador, com o momento em que acontece, a placa, o fork usado e as últimas linhas do log (sanitizadas). Veja [Como participar](/colaborar/).
