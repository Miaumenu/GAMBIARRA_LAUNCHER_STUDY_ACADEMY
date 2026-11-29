---
aside: false
title: Problemas comuns
---

# Problemas comuns

Os problemas que já apareceram nos testes, com o sinal que ajuda a reconhecê-los e o que fazer. Comece pelo sintoma que você está vendo.

<div class="cartoes-prob">
  <a class="cprob" href="./tela-preta"><i class="i i-tela-preta"></i><h3>Tela preta</h3><p>O mais comum. Oito causas diferentes, cada uma com o seu sinal no log.</p></a>
  <a class="cprob" href="./tela-cinza"><i class="i i-monitor"></i><h3>Tela cinza</h3><p>Imagem apagada, sem contraste ou parada. Ainda sem caso medido: veja o que coletar.</p></a>
  <a class="cprob" href="./shaders"><i class="i i-camadas"></i><h3>Shaders</h3><p>Shaders que não traduzem, mesh shaders, ondas de 64 e cache de pipelines.</p></a>
  <a class="cprob" href="./crash"><i class="i i-alerta"></i><h3>Crash</h3><p>O jogo fechando sozinho: códigos, endereços e a causa de cada um.</p></a>
</div>

## Outros problemas

| Sintoma | Sinal | Causa | O que fazer |
|---|---|---|---|
| Trava no **System Init** | INT3 em `+0x2237178` | O disco virtual `G:` aponta para uma pasta só com o executável | `game_dir` apontando para o pacote completo ([R-002](/funciona/r-002-dlls-reais)) |
| Fecha sozinho com **divisão por zero** | Erro em `+0x28F03E8` | O FSR do console não informa as fases do jitter | Loader real do FidelityFX; com resolução interna menor, `GAMBIARRA_RENDER_SIZE` já corrige ([4.10](/estudos/cache-fsr-abertura)) |
| O jogo encerra sozinho com escrita em `[0]` | Vigia "GPU Loc Sig" | Quadros de 5–7 s; o próprio jogo se fecha quando a GPU demora | Emulação de mesh e perfil low ([R-003](/funciona/r-003-emulacao-mesh), [R-005](/funciona/r-005-perfil-low)) |
| Para na tela de **Termos** | As duas caixas marcadas, o foco não chega a "Confirmar" | A sequência de teclas parava na segunda caixa | Mais um ↓ e Enter; sequência corrigida em [4.11](/estudos/cache-fsr-abertura) |
| **Sem memória** depois de alguns minutos | `E_OUTOFMEMORY` ao fechar uma lista | VRAM pequena estourada | Perfil low: textura 700 MB, buffer de mesh 32 MB ([R-005](/funciona/r-005-perfil-low)) |
| A GPU **para de responder** (TDR) | Logo ao entrar no mundo, com passes cortados | Pular passes inteiros quebra os passes seguintes | Usar `GAMBIARRA_NEUTRAL_PASSES` em vez de `GAMBIARRA_SKIP_PASSES` ([Não funciona](/funciona/nao-funciona)) |
| **Device removed** ao salvar o cache | `DXGI_ERROR_DRIVER_INTERNAL_ERROR` | O arquivo do cache de pipelines é substituído enquanto está mapeado | Mitigação: `GAMBIARRA_LIBRARY_MAP=0`; correção proposta em [4.12](/estudos/cache-fsr-abertura) |
| **Primeiros minutos com buracos** na imagem | Muitos draws "without a host pipeline" | Pipelines sendo compilados; o cache não está salvando | Mesma correção do cache; a 2ª execução deveria vir sem buracos |
| **Travadas grandes** (quadros de centenas de ms) | Paginação alta no Windows na mesma hora | O processo usa mais RAM que a máquina tem | Reduzir a memória da camada ([11.7](/estudos/melhorias-motor)); fechar outros programas |
| Crash por volta dos **25 minutos** (motor de referência) | `0xc0000005` no mesmo ponto | `VICTORY_CARD_COMPARE_EVERY=30` ligado | Não usar essa variável ([Tracker](/estudos/tracker-rtx)) |
| **Rosto ou textura com ruído colorido** no começo de um plano | Avisos "texture picked by index changed after its upload" | A textura aparece antes de terminar de ser enviada à placa | Em estudo (N7, [Tracker](/estudos/tracker-rtx)) |

## Antes de pedir ajuda

1. Anote **em que momento** acontece (abertura, Termos, carregamento, jogo).
2. Guarde as **últimas linhas do log**, sem caminhos pessoais.
3. Diga a **placa**, o **driver** e o **fork** usado.
4. Se der, rode o teste **T1** do [protocolo de testes](/colaborar/protocolo).
5. Registre na sua pasta de colaborador ([Como participar](/colaborar/)).
