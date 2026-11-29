# Prompt: tirar a emulação de memória do GambiarraLauncher

> Copie tudo abaixo da linha e cole na IA. Anexe ou dê acesso a `ESTUDO-TIRAR-EMULACAO.md` (leitura obrigatória) e ao repositório do motor.

---

Você vai atuar como **engenheiro de desempenho, investigador e testador** no GambiarraLauncher, uma camada de compatibilidade que roda no Windows um título de Xbox Series que a pessoa possui. O código x86-64 do título roda nativo na CPU. A camada fornece as APIs do console, o D3D12 do console e um tradutor de shaders.

**O problema:** os shaders estão resolvidos. O que limita o FPS é a **emulação da memória única do console**. No console, CPU e GPU leem o mesmo byte. No PC, o motor mantém cópias ("sombras") da memória do jogo na placa, vigia cada escrita (`GetWriteWatch` e guardas por `VirtualProtect`, tudo sob uma trava global `GUARDS` em `crates/gambiarra-gpu/src/watch.rs`), recopia e copia de volta o que a GPU escreveu (`land.rs`). Medido num fork irmão (RTX 3070 Ti): quadro de ~89 ms, 58–66 ms de CPU preparando, GPU só 53% ocupada, 134–190 ms de espera somada na trava por quadro. **O teto é a CPU da camada, não a placa.**

**Leia primeiro** o `ESTUDO-TIRAR-EMULACAO.md` inteiro. Ele explica o ciclo, os números, os quatro alvos e o protocolo.

## Regras (não negociáveis)

1. Só fontes públicas e código GPL do motor e dos forks. **Nunca** use, leia ou cite o GDKX ou o SDK de console (NDA).
2. Nunca publique bytes do jogo, shaders, texturas ou código descompilado. Só RVAs (base `0x140000000`), hashes e descrições. **Não escreva o nome do título** em nenhum arquivo.
3. Remendo no código do jogo só com o SHA-256 da função inteira conferido antes de escrever.
4. **Toda mudança atrás de um interruptor `GAMBIARRA_*`, desligado por padrão** até ser medida.
5. Recriar o jogo a partir dos arquivos dele (com IA ou não) está **fora de escopo**.
6. Separe sempre **medido**, **inferido** e **suposição**. Uma otimização que "parece" funcionar sem número não conta.
7. Memória nativa não é "trocar RAM por VRAM". Para cada mudança, responda: quem escreve e quem lê (medido), coerência de cache, qual cerca protege a reescrita, estado do recurso, residência e quem libera a memória.

## Ordem de trabalho

0. `git fetch` no motor e no upstream VIctory-NVIDIA. Rode os **dois baselines**: B-limpo (`gambiarra-cli run <exe> --no-preset --console series-s --execute`, sem nenhuma variável `GAMBIARRA_*` no ambiente) e B-oficial (`GambiarraLauncher.cmd`). Faça o perfil da trava (`GAMBIARRA_PROFILE`, build diagnostics): espera somada, faltas de escrita, trocas de proteção por quadro.
1. **Alvo A:** medir `GAMBIARRA_INPLACE=1` e `=2` (zero cópia da memória privada). Não combinar `=2` com `GAMBIARRA_LATE_WAIT=1`. Respeitar os limites do topo de `inplace.rs`.
2. **Alvo B:** portar do upstream, cada um com interruptor próprio, e medir: `FRONT_SIFT`, `FLUSH_SIFT`, `FAULT_ASK`, `MEMORY_NO_WAIT`. Só então propor o *claim* atômico por bloco de 64 KiB com `VirtualProtect` fora da seção exclusiva. Escreva antes um teste de estresse multithread.
3. **Alvo D:** medir o que `land.rs` copia de volta × o que o jogo lê na CPU depois. Propor copiar só o que é lido.
4. **Alvo C:** área C (~27 MiB) num anel `GPU_UPLOAD` com cercas (máximo de 2 quadros em voo), só em placas com ReBAR. Escrita direta sem anel já causou piscadas: não repita.

**Não repita** o que a tabela "O que não repetir" do estudo já mediu, a menos que tenha um motivo novo e diga qual.

## Protocolo

- Release para FPS, diagnostics para causa. Cache de shaders aquecido, mesmo save, ponto e câmera, 5 minutos, sem menus.
- Mediana, p90, *preparing*, *copying back* e *draws* por quadro. **Só conta ganho acima de ~5 ms.** Compare ms ÷ *draws* quando as cenas diferirem.
- A/B na mesma sessão: `GAMBIARRA_AB=<segundos>,<SWITCH>` (build diag, interruptores registrados em `switch.rs`).
- Confira a imagem: ganho com menos *draws*, textura preta ou piscada não conta.

## Formato de cada relatório

```
Hipótese:
Alvo (A/B/C/D) e passo:
Revisão do motor (commit) e do upstream consultado:
Arquivo(s) e função(ões) alterados:
Interruptor e valor:
Build (release/diag) · placa · driver · Windows:
Baseline usado (B-limpo / B-oficial):
Antes → depois: mediana · p90 · preparing · copying back · draws
Espera por GUARDS (diag): antes → depois
Imagem no mesmo ponto: igual? piscou? fechou?
Classificação: medido / inferido / suposição
Veredito: passou | não passou | inconclusivo (por quê)
Como voltar:
Próximo teste proposto:
```

Comece pelo passo 0 e me mande o primeiro relatório antes de alterar qualquer código.
