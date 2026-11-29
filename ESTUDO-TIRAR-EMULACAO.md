# Estudo: tirar a emulação de memória

**Data:** 29/11/2026 · **Motor:** GambiarraLauncher (commit `c06911d`) · **Referência:** briefing do fork Vercetti (base VIctory-NVIDIA, GPL-3.0), recebido em 29/11/2026
**Complementa:** [`ESTUDO-NATIVO-DESEMPENHO.md`](ESTUDO-NATIVO-DESEMPENHO.md) e [`PLANO-NATIVO-DESEMPENHO.md`](PLANO-NATIVO-DESEMPENHO.md) · **Prompt para as IAs:** [`PROMPT-ESTUDO-EMULACAO.md`](PROMPT-ESTUDO-EMULACAO.md)

Conclusão da call: **os shaders estão resolvidos; o que trava é a emulação da memória única do console.** O motor gasta CPU e RAM copiando, vigiando e protegendo memória, em vez de dividi-la como o console divide. Este estudo explica como isso funciona por dentro, onde está o custo e o que atacar, em ordem.

---

## 0. Regras

- **Só fontes públicas.** Nunca usar, ler ou citar o Microsoft GDKX nem o SDK de console (NDA). Base permitida: código GPL do motor e dos forks, documentação pública da Microsoft, AMD e NVIDIA, nossos logs e perfis, engenharia reversa própria do executável.
- **Nada do jogo publicado:** nem bytes, nem shaders, nem código descompilado. Só RVAs (base `0x140000000`), hashes e descrições.
- **O nome do título não aparece em nenhum arquivo.** Use "o título".
- **Remendo no código do jogo** só com o SHA-256 da função inteira conferido antes de escrever.
- **Cada mudança atrás de um interruptor `GAMBIARRA_*`**, desligado por padrão até medir.
- **Um motor só:** o GambiarraLauncher. VIctory, VIctory-NVIDIA e Vercetti são referência e fonte de código para portar (GPL-3.0, com autoria mantida), não alvo.

### Fora de escopo: "recriar o jogo com IA a partir dos arquivos"

A ideia de extrair modelos, mapa, personagens e mecânicas e pedir a IAs que montem "o mesmo jogo para PC" **não entra no projeto**:

- **É cópia de obra protegida**, não interoperabilidade. Reaproveitar arte e conteúdo do jogo para fazer outro executável é exatamente o que o projeto se compromete a não fazer (sem distribuir conteúdo, sem substituir o jogo de quem o comprou).
- **Não funciona tecnicamente.** As mecânicas (física, IA, missões, regras) estão no **código do `.exe`**, não nos arquivos de dados. Os arquivos têm malhas, texturas e áudio. Sem o executável não há jogo para "reconstruir", só um cenário parado.
- **O caminho que funciona** é o que já está pela metade: o código do jogo roda **nativo** na CPU (é x86-64, como o PC), e só a camada entre ele e o Windows precisa ficar fina.

---

## 1. Por dentro: como o console divide a memória e como o motor imita

### No console

Uma memória só. A CPU escreve um byte, sinaliza uma cerca, e a GPU lê **o mesmo byte, no mesmo endereço**. Não existe cópia, não existe vigia de escrita. O jogo declara a intenção de cada alocação nos bits de proteção de `XMemVirtualAlloc` (CPU com cache, write-combined, só GPU), e o hardware faz o resto.

### No PC, com a emulação atual

A GPU do PC não lê a memória do processo do jogo. O motor mantém **sombras** (cópias da memória do jogo que a GPU pode ler) e precisa saber, a cada submissão, o que mudou. O ciclo:

```
 jogo escreve na sua memória
        │
        ▼
 (1) PERGUNTAR o que mudou            watch.rs
     • memória privada: GetWriteWatch (bit sujo por página de 4 KiB, pelo kernel)
     • views físicas: bloco de 64 KiB fica só-leitura; a 1ª escrita FALHA,
       o handler anota "escrito" e devolve a escrita (VirtualProtect)
        │   tudo dentro de UMA trava global: static GUARDS: Mutex<Guards>
        ▼
 (2) RECOPIAR para as sombras         shadow.rs  update / update_free / wide / wide_each
        │
        ▼
 (3) PROTEGER DE NOVO os blocos       watch.rs   guard / protect / cover / protect_alias
        │   (outra chamada de kernel por bloco, de novo dentro da trava)
        ▼
 (4) GPU roda
        ▼
 (5) COPIAR DE VOLTA o que a GPU escreveu   land.rs (GAMBIARRA_LAND)
        │   e abrir a guarda de cada pedaço → mais VirtualProtect e mais faltas
        ▼
 jogo continua (e escreve de novo...)
```

### Por que a CPU "trabalha sem motivo"

- **Uma trava para tudo.** Faltas de escrita das threads do jogo, o refresh das sombras e a cópia de volta passam pela mesma `GUARDS`. Quem segura a trava quase sempre está **dentro de uma chamada ao kernel** (`VirtualProtect`, `GetWriteWatch`). As outras threads ficam na fila.
- **Cada troca de proteção custa ~5 µs**, uma de cada vez (comentário de `titlewrite.rs`). Com ~590–690 por quadro, só isso dá vários ms, e a espera na fila multiplica.
- **O "aliasing" do console:** o jogo mostra a mesma página física em vários endereços. Escrever por um exige abrir todos (`cover`, `open`; acima de `MANY_VIEWS = 64` views o motor desiste de juntar). Uma escrita vira várias trocas de proteção.
- **Copia-se mais do que se lê.** A cópia de volta leva o que a GPU *pode* ter escrito, não só o que a CPU vai ler (H17).

É isso que a call chamou de "não emula igual ao console": o console **não emula nada**. O custo vem de imitar a memória única por cópia e vigia, quando o ideal é cada dado já nascer onde é usado.

---

## 2. Os números

### Vercetti, RTX 3070 Ti 8 GB, Ryzen 7 5800X, 32 GB, ReBAR ligado (briefing; não repetido no Gambiarra)

| Medida | Valor |
|---|---|
| Quadro mediano | ~89 ms (11 fps reais; 22 com frame generation) |
| CPU preparando o quadro | 58–66 ms |
| Cópia de volta | 15–21 ms |
| GPU ocupada | ~53%, com ~24% ociosa "esperando a gente" |
| Thread de envio ocupada | ~83%: ~20% em refresh de sombras, ~11% esperando `GUARDS` (+~9% esperando ajudantes presos nela) |
| Espera por `GUARDS`, somando todas as threads | 134–190 ms por quadro |
| Faltas de escrita do jogo | ~570/quadro, 66–99 ms somados |
| Trocas de proteção | ~690 blocos/quadro, 10 ms dentro de `VirtualProtect` |
| Uma thread do jogo esperando a cerca da GPU | 29% (laço `MONITORX/MWAITX`, RVA `0x4fb0bd7..0x4fb0c22`) |

A comunidade (RTX 4060 Ti, RTX 3080) mede a mesma faixa, ~10 fps reais. **O teto é a estrutura da emulação, não a placa.**

### GambiarraLauncher, RX 550 (`docs/estudos/memoria.md`)

61–173 ms/quadro de cópia CPU → placa, 7,4 GB de RAM lidos pela GPU, VRAM a 176% e 456 MB de RAM livres. Na RX 550 somam-se a falta de VRAM e de ReBAR, mas o mecanismo é o mesmo.

### Como ler

- GPU a 53% com a thread de envio a 83% quer dizer que **a CPU da camada é o gargalo**. Placa mais forte não ajuda.
- Os 29% em `MONITORX/MWAITX` são **espera real** do jogo pela cerca (a instrução roda nativa no Ryzen). É consequência de a GPU começar tarde, não causa. Some quando a submissão sair mais cedo.

---

## 3. "Frequências": o que é real

| Afirmação | Veredito |
|---|---|
| "A placa não usa a frequência como devia" | **Procede.** A GPU fica ociosa ~30 vezes por quadro, o driver baixa o clock e a próxima submissão começa devagar. Medido: 30 ms viram 38–40 ms. Já existe `GAMBIARRA_CARD_AWAKE=1` (`host/awake.rs`; ligado no `GambiarraLauncher.cmd`). Trata o sintoma; a causa são as lacunas da CPU |
| "O processador é usado sem motivo" | **Procede.** Trava única + chamadas de kernel + faltas de página (seção 1) |
| "Aloca muita coisa em todas as memórias" | **Procede.** Sombras duplicam a memória do jogo (RAM + upload + placa); na RX 550, 15,9 GB privados |
| "Forçar o clock máximo resolve" | **Não.** Com a CPU como gargalo, a GPU mais rápida só espera mais. `SetStablePowerState` trava no clock **base**, mais lento |

---

## 4. Os quatro alvos, traduzidos para o GambiarraLauncher

Ordem de execução: **A → B → D → C**. A é a maior fatia e já existe; B é o maior custo de CPU; D é medição barata; C depende de ReBAR.

### Alvo A: memória privada lida direto pela placa (zero cópia)

- **Por quê:** o pool "Game Virtual" (`XMemVirtualAlloc`, `0x22004`, ~1.162–1.614 MiB) tem **100%** dos vertex e index buffers (medido no Series S). Hoje é copiado e vigiado.
- **Já existe no Gambiarra:** `GAMBIARRA_INPLACE` (`crates/gambiarra-gpu/src/inplace.rs`):
  - `=1`: janelas de memória privada inteira deixam de ser copiadas; um trecho da alocação do jogo vira heap da placa e a janela é um buffer em cima dele.
  - `=2`: também os buffers do jogo, menos os grandes na VRAM.
  - `GAMBIARRA_INPLACE_MB` (padrão 4096) limita quanto fica assim, porque abrir **trava as páginas** na RAM.
  - `GAMBIARRA_INPLACE_PROBE` é só a sonda e o censo; não é o mesmo interruptor.
- **Tarefa:** medir `=1` e `=2` pelo protocolo (seção 7). Se ganhar, listar o que impede ligar por padrão.
- **Limites (topo de `inplace.rs`):**
  - páginas travadas: `VirtualProtect`/`VirtualFree` falham, então não serve para memória vigiada por guarda;
  - buffer só com `ALLOW_CROSS_ADAPTER`;
  - textura só *row-major* de 1 nível;
  - **nunca** `UpdateTileMappings` nesses heaps (derruba o driver);
  - o *page pool* das views é `SEC_RESERVE` e é recusado.
- **Cuidado:** a premissa do `=2` é que "nada lê memória do jogo que uma submissão ainda não executada escreve por esse buffer". **Não combinar `=2` com `GAMBIARRA_LATE_WAIT=1`**, que adia as esperas.
- **Critério:** −5 ms ou mais na mediana, imagem igual, mesma contagem de *draws*.

### Alvo B: tirar o kernel de dentro da trava `GUARDS`

- **Por quê:** é a maior perda de CPU medida (134–190 ms de espera somada por quadro).
- **Como está no Gambiarra:** igual ao VIctory. `static GUARDS: Mutex<Guards>` (`watch.rs`, ~linha 1556); `guard`, `protect`, `unguard`, `cover`, `open` e `protect_alias` recebem `&mut Guards` e chamam `VirtualProtect` com a trava segura. O `JOURNAL` (`GetWriteWatch`) já é `RwLock`.
- **Antes de escrever código novo, portar e medir do upstream VIctory-NVIDIA** (não existem no Gambiarra hoje): `FRONT_SIFT`, `FLUSH_SIFT`, `FAULT_ASK`, `MEMORY_NO_WAIT`. Cada um com o prefixo `GAMBIARRA_`, desligado por padrão.
- **Desenho comprovado em outro fork** (o "renderer port #6"/`PORT_GUARD`, do Belobug): trava leitor/escritor + *claim* por bloco de 64 KiB em **bits atômicos**, e as trocas de proteção **fora** da seção exclusiva. Medido lá: espera do jogo de 29 ms para ~2 ms por quadro. Exige trocar a estrutura de blocos (`BTreeMap` com `&mut`) por um vetor de bits atômicos.
- **Já tem a mesma filosofia no Gambiarra:** `titlewrite.rs` (`GAMBIARRA_COPY_BESIDE`, `GAMBIARRA_STORE_BESIDE`) escreve "ao lado" da guarda pela view própria do `inplace`, sem trocar proteção. No Vercetti, ficou dentro da variação; medir no Gambiarra antes de descartar.
- **Cuidado:** corrida entre "bloco marcado limpo" e "escrita que chegou durante o `VirtualProtect`". O *claim* precisa garantir que a proteção só vale depois que o bit limpo foi publicado. Escrever um teste de estresse em `crates/gambiarra-gpu/tests` (várias threads escrevendo e protegendo o mesmo bloco) antes de medir FPS.
- **Critério:** espera somada por `GUARDS` cai pela metade e a mediana cai ≥ 5 ms, sem textura nem geometria velha.

### Alvo D: copiar de volta só o que a CPU lê

- **Por quê:** 15–21 ms/quadro (Vercetti); na RX 550, a cópia de volta de janelas que a GPU **nunca escreve** (0 MB escritos, Fase 1b).
- **No Gambiarra:** `land.rs` (`GAMBIARRA_LAND`, ligado por padrão) já junta os pedaços num passe só e compara 32 bytes por vez. `Shadow::gpu_writes` (`shadow.rs`) marca o que a GPU pode escrever.
- **Tarefa:** medir **o que é copiado de volta × o que o jogo lê de fato na CPU** nos próximos quadros (contar leituras das páginas que pousaram). O que nunca é lido não precisa voltar; o que só é lido muito depois pode voltar sob demanda (falta de leitura).
- **Liga com H17** (falso alarme: memória que a GPU *poderia* escrever é tratada como escrita inteira).
- **Critério:** MB copiados de volta caem ≥ 50%, sem dado velho na CPU (conferir com o A/B).

### Alvo C: constantes por quadro direto na VRAM (ReBAR)

- **Por quê:** a área C (`0x8404`, ~27 MiB: constantes, vértices dinâmicos, argumentos indiretos) é reescrita todo quadro e passa por sombra + refresh.
- **Tarefa:** a área C como **anel** `D3D12_HEAP_TYPE_GPU_UPLOAD` com cercas: a CPU só reescreve a fatia do quadro N depois que a GPU terminou o N-2 (o jogo mantém no máximo 2 quadros em voo; `docs/nativo/arquitetura/memoria.md`). Endereços: seção Nativo do Academy, "Remendo 1".
- **Cuidado:** `WINDOWS_BAR_MB=1024` no Vercetti (equivalente `GAMBIARRA_WINDOWS_BAR_MB`) **piorou e causou piscadas**: a CPU escrevia direto onde a GPU ainda lia. Escrita direta sem anel e sem cerca não serve.
- **Placas:** só com ReBAR (`GPUUploadHeapSupported`). Na RX 550 o anel fica em `UPLOAD` (RAM), e o ganho é só tirar a sombra e o refresh.
- **Critério:** sem piscada em 5 minutos; −5 ms ou mais na mediana.

---

## 5. O que não repetir (medido no Vercetti)

Estes resultados são de **outro motor**. Valem como aviso, não como prova no Gambiarra. Repetir só o que tiver equivalente e motivo novo.

| Interruptor (Vercetti) | Resultado | Equivalente no Gambiarra |
|---|---|---|
| `FAULT_UNLOCKED=1` | 92,6 contra 89,5 ms, sem ganho | não existe |
| Pilha de memória desligada (`SLOT_EVICT`/`ALLOCATOR_TRIM`/`BUDGET_PACK=0`) | 128 ms, muito pior | verificar nomes |
| `THIN=0` + `ASYNC_SUBMIT=1` | rosto para de piscar, mas 105 ms | `GAMBIARRA_THIN`, `GAMBIARRA_ASYNC_SUBMIT` |
| `COPY_BESIDE`, `STORE_BESIDE`, `GUARD_HOT` | dentro da variação | os dois primeiros existem |
| `THIN_THREADS=4` + `WIDE_THREADS=4` | 101 ms, pior | `GAMBIARRA_THIN_THREADS` existe |
| `ALIAS_RUNS=1` | dentro da variação | não existe |
| `WINDOWS_BAR_MB=1024` | pior e piscadas | `GAMBIARRA_WINDOWS_BAR_MB` |
| `FILL_TITLE=1` | sem ganho (comunidade) | `GAMBIARRA_FILL_TITLE` |

---

## 6. O que ninguém está olhando

1. **Descritores além do limite.** O título pede 1.245.184 views; o heap portátil do motor tem `PORTABLE_VIEWS = 1_000_000` (`descriptor/host.rs`). As acima leem **slot nulo**: textura preta. É causa de **imagem errada**, não de FPS, mas falseia comparações ("ganhou porque desenhou menos"). Liga com H11. Medir quantas views passam do limite por cena.
2. **Faltas de página do Windows** além das faltas das guardas. Na RX 550 (456 MB livres), parte das "faltas de escrita" pode ser paginação de verdade. Separar as duas no perfil.
3. **Aliasing de views.** O custo por escrita cresce com o número de views da mesma página física. Medir a distribuição (quantas páginas têm 1, 2–8 e 9–64 views). Se a maioria for 1, o caminho de `cover` está pagando por um caso raro.
4. **Medir por desenho.** Quando as cenas diferem, comparar ms ÷ *draws*. Um ganho com menos *draws* ou textura errada não conta.
5. **A GPU que espera também é sinal.** "~24% ociosa esperando a gente" é a medida mais direta do custo da camada. Acompanhar junto com a mediana.

---

## 7. Protocolo de medição

- **Build release** para FPS; **build diagnostics** só para achar causa (perfil `GAMBIARRA_PROFILE`, A/B, estatísticas de `copystat.rs`).
- Cache de shaders aquecido, **mesmo save, mesmo ponto, mesma câmera**, 5 minutos parado ou andando devagar, sem menus nem cutscenes.
- Medir pelo stderr do release: mediana, p90, *preparing*, *copying back*, *draws* por quadro. **Só conta ganho acima de ~5 ms** (variação entre sessões).
- **A/B na mesma sessão** (build diag): `GAMBIARRA_AB=<segundos>,<SWITCH>[,...]`, só para os interruptores que o código registra para isso (`switch.rs`, `ab.rs`).
- **Dois baselines** (do `PLANO-NATIVO-DESEMPENHO.md`): B-limpo (`--no-preset`, sem nenhuma `GAMBIARRA_*`) e B-oficial (`GambiarraLauncher.cmd`, que já define 21 variáveis). Dizer contra qual se compara.
- Conferir a imagem no mesmo ponto antes e depois (descrever; não publicar a arte do jogo).
- Registrar: revisão, arquivo e função alterados, comando, resultado e como voltar.

---

## 8. Ordem e portões

| Passo | Alvo | Portão para seguir |
|---|---|---|
| 1 | Baselines + perfil da trava `GUARDS` (espera somada, faltas, trocas de proteção) | Números do Gambiarra no lugar dos do Vercetti |
| 2 | **A** · `GAMBIARRA_INPLACE=1`, depois `=2` | −5 ms ou motivo documentado de não ganhar |
| 3 | **B** · portar `FRONT_SIFT`/`FLUSH_SIFT`/`FAULT_ASK`/`MEMORY_NO_WAIT`; depois o *claim* atômico | Espera por `GUARDS` −50%; teste de estresse passando |
| 4 | **D** · censo de cópia de volta × leitura | MB de volta −50% sem dado velho |
| 5 | **C** · anel `GPU_UPLOAD` da área C (só ReBAR) | 5 min sem piscada; −5 ms |
| 6 | Consolidar | Cada ganho vira receita; cada fracasso, "Não funciona" |

Antes de cada passo: `git fetch` no motor e no upstream VIctory-NVIDIA. Ele recebe muitos commits por dia e pode já ter resolvido.
