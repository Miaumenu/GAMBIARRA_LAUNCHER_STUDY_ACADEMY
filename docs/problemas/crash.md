---
aside: false
title: Crash
---

# Crash e o jogo fechando sozinho

Cada crash deixa um sinal no log: um endereço, um código de erro ou uma mensagem. Procure o seu sinal na tabela.

## Pelo sinal no log

| Quando | Sinal | Causa | O que fazer |
|---|---|---|---|
| Logo ao abrir | INT3 em `+0x2237178` (**System Init**) | O disco virtual `G:` aponta para uma pasta só com o executável | `game_dir` no pacote completo ([R-002](/funciona/r-002-dlls-reais)) |
| Nos primeiros segundos | **Divisão por zero** em `+0x28F03E8` | O FSR do console não informa as fases do jitter | Loader real do FidelityFX; com resolução interna menor, `GAMBIARRA_RENDER_SIZE` já corrige ([4.10](/estudos/cache-fsr-abertura)) |
| Abertura, BVH ou vídeo | Crashes que somem com as DLLs reais | Stubs de DLL respondendo "OK" sem preencher a resposta | DLLs reais do pacote e `GAMBIARRA_BVH_BUILDER=0` ([R-002](/funciona/r-002-dlls-reais)) |
| Primeiros quadros, sem imagem | `0xc0000005` em `gambiarra-image+0xb5a5f8`, leitura em `0x68` | Visto junto com as root signatures recusadas, antes do Shader Model 6.6 | [R-001 Agility SDK](/funciona/r-001-agility-sdk) |
| Placa fraca, quadros longos | Escrita em `[0]`, vigia **GPU Loc Sig** | O próprio jogo se fecha quando a GPU demora 5–7 s num quadro | Encurtar o quadro: [R-003](/funciona/r-003-emulacao-mesh) e [R-005](/funciona/r-005-perfil-low) |
| Depois de alguns minutos | `E_OUTOFMEMORY` ao fechar uma lista | VRAM estourada (visto aos ~260 s numa placa de 2 GB) | [R-005 Perfil low](/funciona/r-005-perfil-low) |
| Ao entrar no mundo | A GPU para de responder (**TDR**) | Passes inteiros pulados com `GAMBIARRA_SKIP_PASSES` | Usar `GAMBIARRA_NEUTRAL_PASSES` ([Não funciona](/funciona/nao-funciona)) |
| Ao salvar o cache | **Device removed**, `DXGI_ERROR_DRIVER_INTERNAL_ERROR` | Arquivo do cache trocado enquanto mapeado | `GAMBIARRA_LIBRARY_MAP=0` e [4.12](/estudos/cache-fsr-abertura) |
| Por volta dos 25 minutos (motor de referência) | `0xc0000005` sempre no mesmo ponto | `VICTORY_CARD_COMPARE_EVERY=30` ligado | Não usar essa variável ([Tracker](/estudos/tracker-rtx)) |
| ~77 s no jogo (motor de referência, RTX 4060 Ti) | Falta de memória | `VICTORY_TEXTURE_ROOM_PERCENT=93` alto demais para 23,8 GB de RAM | Usar 78; estável em várias sessões ([RTX 4060 Ti](/placas/rtx-4060-ti)) |
| Chamadas de FSR 4 | "FSR4 FAILED" e métodos `0x218`/`0x1c8` sem implementação | O FSR 4 do console passa por métodos de pipeline que a camada não tem | Em estudo ([H4](/estudos/hipoteses)); caminho do FSR 3 pelo loader de PC |

## Travadas que parecem crash

| Sinal | Causa | O que fazer |
|---|---|---|
| Janela "Não respondendo", esbranquiçada | Quadro de mais de 5 s | [R-005](/funciona/r-005-perfil-low) desliga o fantasma de janela |
| Quadros de centenas de ms, paginação alta no Windows | O processo usa mais RAM do que a máquina tem | Reduzir a memória da camada ([11.7](/estudos/melhorias-motor)) e fechar outros programas |
| Tela de carregamento escura parada perto do quadro ~2.048 | Instabilidade em placa fraca; com o save `SARC0015 v32` também travou | Fechar e tentar de novo; trocar o save ([4.11](/estudos/cache-fsr-abertura)) |

## Para mandar num relatório

1. O **código** e o **endereço** do crash (`0xc0000005`, `+0x...`) e as 30 últimas linhas do log, sanitizadas.
2. **Em que momento** e **depois de quanto tempo** aconteceu.
3. Quais **variáveis** estavam ligadas.
4. Se repete sempre no mesmo ponto ou muda.
