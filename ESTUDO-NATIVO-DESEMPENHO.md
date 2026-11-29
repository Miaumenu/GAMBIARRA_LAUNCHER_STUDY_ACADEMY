# Estudo: deixar o GambiarraLauncher mais nativo e mais rápido

**Data:** 29/11/2026 · **Motor:** GambiarraLauncher (`Miaumenu/GAMBIARRA_NATIVE_LAUNCHER`, crates `gambiarra-*`, variáveis `GAMBIARRA_*`)
**Para quem:** uma IA (ou uma pessoa) que vai **executar testes** num PC com o título. Este arquivo não roda nada sozinho: ele diz o que testar, em que ordem, como medir e quando um resultado vale.

Três frentes de estudo:

1. **De emulador para nativo:** trocar a memória emulada (cópias RAM ↔ VRAM) por memória nativa do PC.
2. **Texturas ("HLSS"), em quatro leituras:** upscaling, compressão BCn, shaders de textura e streaming de mips.
3. **"Forçar mega", em quatro leituras:** travar o clock, overclock da VRAM, reusar memória e páginas grandes.

Depois vêm o que **não estamos vendo** (seção 5), a **matriz de testes** (seção 6) e o plano das **futuras abas do site** (seção 7).

Como ler as evidências: **Medido** = está num log ou relatório. **Código** = está escrito no motor (arquivo citado). **Suposição** = falta medir. Nenhum número aqui foi inventado; o que não tem fonte está marcado como suposição.

---

## 0. Regras para quem testa

1. **Só fontes públicas.** Headers do Xbox-GDK (MIT), DirectX-Headers, documentação da Microsoft, GPUOpen. Nada do kit de console sob contrato.
2. **Nada do jogo no repositório.** Nem bytes, nem shaders, nem texturas, nem capturas com arte do jogo. Só números, endereços (RVA), hashes e descrições.
3. **Rede desligada.** Nenhum teste liga serviço online.
4. **Um interruptor por vez.** Cada teste muda **uma** variável em relação ao *baseline*. Duas mudanças juntas não provam nada.
5. **Baseline primeiro** (T-00) e de novo no fim do dia. Se o baseline mudou mais de 5%, os testes do dia não valem.
6. **FPS só a partir do degrau `world`.** Abaixo dele o mundo não foi desenhado e o FPS mede tela vazia. A regra está em código (`crates/gambiarra-core/src/preset.rs`) e vale também no relatório.
7. **As variáveis são lidas uma vez, no começo.** Defina-as antes de abrir o título (`preset.rs`: "must be in the environment before the title runs").
8. **Relatório** no formato de `docs/colaborar/arquivos.md` (placa, driver, Windows, build, preset, variáveis, degrau, mediana e p99 do quadro, VRAM, RAM, log).
9. **Overclock e mudanças no Windows são decisão do dono do PC.** A IA propõe e mede; não aplica sozinha (seção 4.2).

---

## 1. Onde estamos (fatos)

### RX 550 (2 GB, sem ReBAR, sem mesh shader)

| Medida | Valor | Fonte |
|---|---|---|
| VRAM em uso / orçamento | 2.754 / 1.564 MB (**176%**) | `docs/estudos/memoria.md` 4.5 · Medido |
| Alvos de render | 1.018 MB, **tamanho fixo**, não acompanham a resolução | idem, Figura 3 · Medido |
| Texturas do jogo na placa | 245 MB (+ 576 MB de pool) | idem · Medido |
| RAM lida pela GPU pelo PCIe | 7,4 GB | idem · Medido |
| RAM privada do processo | 15,9 GB, com **456 MB livres** no PC | idem · Medido |
| Cópia CPU → placa por quadro | 61–173 ms, 45–156 MB | idem, Tabela 7 · Medido |
| Janelas só-leitura da GPU | 1.910–1.918 MB, **0 MB** escritos pela GPU | idem, Fase 1b · Medido |
| Listas de comando | 671 vivas, **241 nunca resetadas** | idem, Tabela 7 · Medido |
| Alocações pequenas da camada | 1,26 mi blocos, 217 MB abaixo de 4 KiB | idem · Medido |
| Mesh shaders | 35% dos shaders; rodam por emulação em compute (R-003) | `docs/funciona/r-003-emulacao-mesh.md` · Medido |

### RTX 3060 Ti (8 GB, ReBAR)

| Medida | Valor | Fonte |
|---|---|---|
| GPU do jogo dentro do quadro | ~38 ms de ~71 ms | H10, `docs/estudos/hipoteses.md` · Medido (motor de referência VIctory) |

As medições de RTX foram feitas com o motor de referência (VIctory/AconteseNvidia), não com o GambiarraLauncher. Cada resultado de lá precisa ser repetido com o GambiarraLauncher.

**Conclusão de partida:** o gargalo não é a GPU calculando. É **dado indo e voltando**: cópias por quadro, GPU lendo RAM pelo barramento e VRAM estourada. As três frentes atacam isso.

---

## 2. Frente 1: de emulador para nativo (RAM ↔ VRAM)

### 2.1 A ideia

No console há uma memória só. A emulação imita isso **copiando**: a memória do jogo fica na RAM, cada buffer que um *draw* usa ganha uma cópia no host (`shadow.rs`), a vigia de escrita (`watch.rs`) diz o que mudou, e o que a GPU escreveu volta para a RAM. "Nativo" é cada dado morar **onde quem o usa mais está**, sem cópia:

| Quem escreve → quem lê | Destino nativo | Cópia por quadro? |
|---|---|---|
| CPU escreve, GPU lê (constantes, vértices dinâmicos) | Anel `GPU_UPLOAD` (com ReBAR) ou `UPLOAD` | Não |
| GPU escreve e lê (alvos de render, UAVs) | `DEFAULT`, `CreatePlacedResource` com aliasing | Não |
| Streaming (texturas, malhas) | `UPLOAD` uma vez → `DEFAULT`/reserved | Só na carga |
| GPU escreve, CPU lê (raro, provado) | `READBACK` | Só o necessário |
| Só-leitura da GPU, já na RAM do jogo | Heap aberto **sobre a própria memória do jogo** | Não |

### 2.2 O que já existe no motor

| Alavanca | Onde | Interruptor | Estado |
|---|---|---|---|
| Heap aberto sobre a memória do jogo (a GPU lê os bytes do jogo, sem cópia) | `crates/gambiarra-gpu/src/inplace.rs` | `GAMBIARRA_INPLACE=1` (janelas de memória privada inteira) e `=2` (também os buffers do jogo, menos os grandes na VRAM); `GAMBIARRA_INPLACE_MB` (padrão 4096) limita quanto. À parte, `GAMBIARRA_INPLACE_PROBE=1` faz sonda e censo aos 30 e 150 s | **Código.** Já serve *draws*; desligado por padrão e sem medição no GambiarraLauncher (ver `ESTUDO-TIRAR-EMULACAO.md`, Alvo A) |
| Classificação da memória pela intenção do jogo | `crates/gambiarra-gpu/src/memclass.rs` | — | **Código.** "Measurement only: nothing here changes where memory is placed" |
| Janelas de 1 MiB em vez da grade de 4 MiB (H6) | `crates/gambiarra-gpu/src/shadow.rs` | `GAMBIARRA_WINDOW_KB=1024` (potência de 2, mínimo 64) | Código; medido só na RTX (S5) |
| Janelas na VRAM visível à CPU (ReBAR) | `shadow.rs` | `GAMBIARRA_WINDOWS_BAR_MB` | Medido: recusado na RX 550 (`supported=false`) |
| Janelas na VRAM com o lado da CPU na RAM | `shadow.rs` | `GAMBIARRA_CARD_WINDOWS_MB` | Código; sem espaço na RX 550 |
| Uma *view* de seção reaproveitada por janela | `crates/gambiarra-hle/src/modules/xmem.rs` | `GAMBIARRA_SECTION_WINDOW=0` desliga | Ligado por padrão |
| Memória por endereço (BVH, shaders que leem endereço cru) na placa | `crates/gambiarra-gpu/src/memory.rs`, `shadow.rs` | `GAMBIARRA_MEMORY_CARD_MB` (padrão 4 GiB) | Código |
| Upload em arenas abaixo de 2^37 | `crates/gambiarra-gpu/src/upload.rs` | `GAMBIARRA_UPLOAD_LOW=0` desliga | Ligado por padrão |
| Proposta: cópia principal das janelas write-combined na placa | (não existe) | `GAMBIARRA_WC_ON_CARD_MB` é **só proposta** no estudo de memória, não está no código | Falta implementar |

### 2.3 O que falta (em ordem)

1. **Usar o `memclass` para decidir, não só para medir.** Pool `0x2404` (write-combined, 1.277 MB): a CPU escreve e nunca lê, então pode morar na placa sem cópia de volta. Hoje ele é medido e copiado do mesmo jeito que o resto.
2. **Medir e estender o heap sobre a memória do jogo** (`GAMBIARRA_INPLACE`, H14). Hoje cobre memória privada; as janelas só-leitura das views (~1,9 GB com espelho e cópia) esbarram em dois bloqueios conhecidos (seção 5.3).
3. **Fechar H17:** memória que a GPU *poderia* escrever é tratada como escrita inteira, e a CPU espera a placa ou procura escritas que não aconteceram. Ver se `shadow.rs` (`Shadow::gpu_writes`) tem esse falso alarme.
4. **Levar as ideias da via "Native" para o motor.** A seção Native do site descreve outro motor (`crates/shaders`, iniciador RKP). Equivalentes:

| Ideia da via Native | Equivalente `GAMBIARRA_` | Situação |
|---|---|---|
| Pools em `DEFAULT`/placed/reserved | `tiles.rs` (reserved), `pool.rs` | Parcial |
| Anéis `GPU_UPLOAD`/`UPLOAD` explícitos | `upload.rs`, `GAMBIARRA_WINDOWS_BAR_MB` | Parcial (sem ReBAR na RX 550) |
| `ID3D12Fence` real no lugar da cerca em RAM | `crates/gambiarra-gpu/src/fence.rs` | Verificar se a cerca do jogo já é a do Windows |
| Listas agrupadas e `BarrierGroups` reais | `list.rs`, `queue.rs` | Verificar: o estudo mediu ~210–303 listas/quadro e ~30 envios síncronos na emulação |
| `READBACK` só com leitura provada | `shadow.rs` (cópia de volta) | Falta: 43 ms de cópia de volta sobre memória que a GPU não escreve |

### 2.4 Hipóteses desta frente

- **N1.** Desligar a cópia de volta das janelas que o censo mostra sem escrita da GPU corta ~40–60 ms/quadro na RX 550. *Suposição; base: 43 ms + 19 ms medidos de cópia de volta.*
- **N2.** Janelas de 1 MiB (`GAMBIARRA_WINDOW_KB=1024`) reduzem a RAM das janelas perto de 1 GB (H6). *Suposição.*
- **N3.** O heap sobre a seção (H14) elimina o espelho das janelas só-leitura sem gastar VRAM, também na RX 550. *Suposição; a sonda de `inplace.rs` diz se o driver aceita.*

---

## 3. Frente 2: texturas, as quatro leituras de "HLSS"

### 3.1 Upscaling (renderizar menor e reconstruir)

**Código:** `GAMBIARRA_RENDER_SIZE=WxH` (640x360 a 1920x1080, múltiplos de 8; `crates/gambiarra-loader/src/windows.rs`) muda a tabela de modos de vídeo do título e remenda dois pontos, só na build conhecida:

- uma checagem da arena de 64 MB dos alvos de render;
- a divisão por zero do *jitter* do upscaler, que vira `frame & 7` porque **a DLL de upscaler do console é recusada**.

Receita: [R-004](docs/funciona/r-004-resolucao-interna.md).

**O que ninguém mediu:** com a DLL de upscaler recusada, **quem reconstrói a imagem** quando se renderiza menor? O caminho do título roda com *jitter* de 8 fases, mas a etapa de upscaling em si pode estar ausente (imagem pequena esticada, ou TAA sem reconstrução). Isso decide se vale a pena:

| Opção | Precisa de | Custo | Placas |
|---|---|---|---|
| **FSR 1** (espacial) | Só a imagem final | Muito baixo (um passe) | Todas, inclusive RX 550 |
| **FSR 2/3** (temporal, MIT, GPUOpen) | Cor, profundidade, vetores de movimento, *jitter* | Médio; na RX 550 pode custar mais do que economiza | Todas |
| **DLSS** | SDK da NVIDIA, os mesmos insumos do FSR 2 | Baixo (Tensor cores) | Só RTX |
| **XeSS** | Os mesmos insumos do FSR 2 | Médio fora da Intel Arc | Todas (DP4a) |

O título já gera vetores de movimento e *jitter* para o próprio FSR. Plugar o FSR 2/3 de PC onde a DLL do console era chamada é a forma mais nativa: o mesmo ponto, com uma implementação de PC.

**Ponto crítico na RX 550:** os alvos de render (1.018 MB) **não diminuem** com a resolução (Figura 3). A arena de 64 MB citada no remendo é só uma das áreas. Enquanto os alvos não acompanharem `RENDER_SIZE`, renderizar menor economiza GPU, mas não VRAM.

### 3.2 Compressão de textura (BCn)

**Código:** `crates/gambiarra-formats/src/bcpack.rs` decodifica BCPack (o empacotamento sem perda de BC1–BC7 que o hardware de DirectStorage do console desfaz) **para blocos BCn**, não para RGBA. `GAMBIARRA_TEXTURE_MAX` só limita texturas "block-compressed 2D" (`resource.rs`).

**O que falta provar:** que **toda** cópia de textura no host fica em BCn. Uma textura BC1 de 2048² ocupa ~2,7 MB com mips; em RGBA8, ~22 MB (8×). Basta um caminho que descompacte (fallback de formato, *staging*, destile em `texture.rs`) para estourar 2 GB. Teste T-21: contar, no log de contabilidade da placa, os MB por formato DXGI.

### 3.3 Shaders de textura (o "HLSL" da leitura)

Os shaders são traduzidos de GFX10 para DXIL (`gambiarra-shader`), não escritos em HLSL. As alavancas de textura no caminho do shader e do sampler:

| Alavanca | Interruptor | Efeito |
|---|---|---|
| Limitar o maior mip mantido | `GAMBIARRA_TEXTURE_MAX=<lado>` ou `auto` (1024 abaixo de 70% do orçamento, 512 abaixo de 85%, depois 256) | Menos VRAM; textura mais borrada |
| Começar a *view* pelo nível mantido | `GAMBIARRA_HELD_LEVELS=0` desliga | Junto com o anterior |
| Orçamento de texturas | `GAMBIARRA_TEXTURE_BUDGET_MB` (preset GCN: 700) | Teto de VRAM para texturas |
| Folga da placa para texturas | `GAMBIARRA_TEXTURE_ROOM_PERCENT` (50 a 97) | Quando parar de subir |

**Custo que não aparece no FPS:** `texture.rs` destila (*detile*) a textura do layout do console sempre que a memória muda. Nas *views* de páginas físicas, que não podem ser vigiadas, o motor calcula **um hash da memória inteira a cada envio** que amostra a textura. Medir o tempo de CPU disso (T-23).

**Ideia não testada:** viés de LOD (`MipLODBias` positivo) nos samplers quando a VRAM aperta. A GPU pede mips menores sem mexer nos recursos. É mais suave que cortar níveis e não exige recriar texturas. *Suposição.*

### 3.4 Streaming de mips (carregar só o que se vê)

**Código:**

- `crates/gambiarra-gpu/src/tiles.rs`: níveis sob demanda com `CreateReservedResource` (`GAMBIARRA_LEVELS_ON_DEMAND=1`; preset GCN liga). A corrida 189 contou **2,2–3,0 GB** de cópias em níveis que o jogo nem tinha mapeado.
- `pool.rs`: texturas cortadas de blocos (`GAMBIARRA_TEXTURE_POOL=0` desliga). Alocar uma por uma custava ~310 µs cada e deixava o mundo ~40 s sem textura.
- `texture/ahead.rs` e `residency.rs`: trabalho antecipado com admissão por memória.

**Falta medir por placa:** *Tiled Resources Tier* e *Sampler Feedback Tier* (`CheckFeatureSupport`). O GCN 4 (RX 550) provavelmente não tem *sampler feedback*. Sem ele, o motor depende do que o jogo mapeia (como hoje), e isso já é um bom sinal. Com ele (RDNA 2+, RTX 20+), dá para subir só os mips que a GPU de fato amostrou. *Suposição até medir.*

**Cuidado medido** (`docs/nativo/arquitetura/memoria.md`): nunca `UpdateTileMappings` sobre heap aberto de *file mapping*. Isso derruba o driver com `0x887A0005`.

---

## 4. Frente 3: "Forçar mega", as quatro leituras

### 4.1 Travar o clock (não deixar a placa "dormir")

**Código e medição:** `crates/gambiarra-gpu/src/host/awake.rs`, `GAMBIARRA_CARD_AWAKE=1` (desligado por padrão). A placa fica ociosa ~30 vezes por quadro, por 1–2 ms, enquanto a CPU prepara o próximo envio. O driver entende carga leve e baixa o clock. **Medido:** um quadro cujas listas levam 30 ms de uma vez passa a levar **38–40 ms** com as esperas (`gambiarra replay --pace`). A solução mantém um grupo de 64 threads contando numa fila de compute.

**Armadilha:** `ID3D12Device::SetStablePowerState(TRUE)` parece "travar o clock alto", mas trava no **clock base** (mais baixo, para *profiling* repetível) e exige o modo desenvolvedor do Windows. Não usar para desempenho.

**Fora do motor (decisão do usuário):** plano de energia "Alto desempenho", "Desempenho máximo" para o processo no painel do driver, *Hardware-accelerated GPU scheduling* (HAGS) ligado e desligado. Registrar sempre no relatório (seção 5.5).

### 4.2 Overclock da VRAM

Fica **fora do motor**. Ferramentas do fabricante (AMD Adrenalin → Ajuste; MSI Afterburner), por conta e risco do dono da placa. Pode travar, corromper imagem ou reduzir a vida útil.

Por que pode ajudar pouco aqui: o gargalo medido é o **barramento PCIe** (7,4 GB lidos da RAM) e as cópias da CPU, não a banda da VRAM. Subir o clock da GDDR5 acelera o que já está na placa, não o que vem pela PCIe. **Hipótese F1:** overclock de memória dá menos de 5% na RX 550 nas condições atuais. A IA só **mede** com e sem (T-32), com o usuário aplicando o ajuste.

### 4.3 Reaproveitar a memória já alocada

| Alavanca | Interruptor | Estado |
|---|---|---|
| Blocos de textura e *staging* | `GAMBIARRA_TEXTURE_POOL` (ligado) | Código |
| Pedaços de *scratch* compartilhados entre listas | `GAMBIARRA_SCRATCH_POOL` (ligado; `=0` volta a 4 MiB por lista) | Código |
| Buffers de *snapshot* mantidos | `GAMBIARRA_SNAPSHOT_POOL` (padrão 8) | Código |
| Aliasing dos alvos só-GPU (Pool 4, 1.790 MB) | `CreatePlacedResource` + barreira de aliasing | A medir no GambiarraLauncher |
| **Listas nunca resetadas** (241 de 671; 103 MB) | — | **Falta.** Possível vazamento ou cache sem reuso |
| **1,26 mi alocações pequenas** (217 MB abaixo de 4 KiB) | — | **Falta.** Candidato a *slab allocator* por tamanho |

### 4.4 Páginas grandes ("mega" = páginas de 2 MiB)

- **CPU:** `VirtualAlloc(..., MEM_LARGE_PAGES)` exige o privilégio `SeLockMemoryPrivilege` (política de segurança local, reinício de sessão) e a memória **não pode ser paginada**. Com 15,9 GB privados e 456 MB livres, travar páginas pioraria a falta de RAM. Só faz sentido para arenas pequenas e quentes do motor, nunca para a memória do jogo. *Hipótese F2: ganho abaixo de 3%; testar só depois de resolver a RAM (5.1).*
- **GPU:** o D3D12 já usa páginas de 64 KiB (alinhamento padrão) e o driver promove para 2 MiB em recursos grandes. Ganho possível só alinhando os blocos do `pool.rs` a 2 MiB. *Suposição.*

---

## 5. O que não estamos vendo

### 5.1 O PC está paginando

456 MB livres com 15,9 GB privados quer dizer que o Windows está jogando páginas para o disco, e cada falta de página pode custar milissegundos **dentro do quadro**. Nenhum relatório mede isso. **Antes de qualquer otimização de GPU:** PerfMon → `Memory\Page Faults/sec`, `Memory\Pages Input/sec` e `Paging File\% Usage` durante 60 s de mundo (T-01). Se `Pages Input/sec` passar de algumas centenas, o primeiro ganho é **RAM** (mais RAM física, ou reduzir espelhos: N1, N2, N3), não GPU.

### 5.2 A largura do PCIe da RX 550

Muitas RX 550 ligam em **PCIe 3.0 x8** (~7,9 GB/s teóricos), e algumas placas-mãe dão menos (x4 no slot de baixo, ou PCIe 2.0). Com 7,4 GB de RAM lidos pela GPU, a largura do link decide o teto. Conferir no GPU-Z ("Bus Interface") **com a placa em carga** (T-02). *Suposição até medir.*

### 5.3 Os dois bloqueios do heap sobre a memória do jogo (H14)

Medido em `inplace.rs`:

- `OpenExistingHeapFromAddress*` **trava as páginas**: enquanto o heap existe, `VirtualProtect` e `VirtualFree` falham (erro 87). Isso conflita com a vigia de escrita **por proteção** (guardas só-leitura nas *views* físicas). O heap só serve para memória vigiada por `GetWriteWatch`, ou de fato só-leitura.
- `OpenExistingHeapFromFileMapping` **recusa seções `SEC_RESERVE`**, e é assim que o `xmem` cria o *page pool* do jogo hoje. Só aceita `SEC_COMMIT`.
- Restrições do heap: buffer com `ALLOW_CROSS_ADAPTER`; textura só *row-major* com 1 nível. Na prática, só **buffers**.

Caminho: (a) medir `GAMBIARRA_INPLACE=1` e `=2`, que já servem a memória privada; (b) censo (`GAMBIARRA_INPLACE_PROBE=1`) para saber quantos MB das views são só-leitura e poderiam virar seção `SEC_COMMIT`; (c) estudar criar essas regiões como `SEC_COMMIT` no `xmem`.

### 5.4 Alvos de render de tamanho fixo

É a maior fatia da VRAM da RX 550 (1.018 MB) e não cai com `GAMBIARRA_RENDER_SIZE`. Sem isso, a Frente 2 economiza GPU, mas não memória. Medir a contabilidade da placa com 1280x720 e com 640x360 (T-11). Se não cair, descobrir onde o título dimensiona os alvos (Ghidra, só RVAs) e se eles saem de uma tabela que o remendo de modos de vídeo não cobre.

### 5.5 Variáveis do Windows fora de controle

HAGS, plano de energia, compressão de memória do Windows (`Get-MMAgent`), tamanho do arquivo de paginação, *Game Mode*, sobreposições (Discord, gravadores) e versão do driver mudam o resultado e não constam nos relatórios. Proposta: o relatório ganha um bloco "Ambiente Windows" obrigatório (T-03).

### 5.6 O preset da RX 550 está desatualizado

`configs/presets/amd-gcn-no-mesh.toml` diz que "o mundo nunca renderiza" nessa classe de placa e que o preset "serve para diagnóstico, não para jogar". Mas a [R-003](docs/funciona/r-003-emulacao-mesh.md) mostra o mundo com emulação de mesh: 2.000–5.000 *draws*, 270 s sem crash. O preset não liga `GAMBIARRA_MESH_SCRATCH_MB=32` nem `GAMBIARRA_RENDER_SIZE`. Atualizar o preset é uma vitória barata: todo mundo com GCN passa a começar do ponto certo.

### 5.7 O custo da emulação de mesh

Com a emulação de mesh, a GPU da RX 550 vai a 80–96% de uso (R-003). A emulação roda cada mesh shader como compute e depois desenha com um vertex shader leitor: é trabalho dobrado e memória intermediária. Medir quantos ms/quadro ela custa (T-24). Pode ser que, na RX 550, isso pese mais do que a memória depois das correções da Frente 1.

### 5.8 Teto da CPU

"Os ~159 ms entre o present e a primeira chamada de lista são o código do jogo rodando nativo" (Tabela 7). Uma parte do quadro é o próprio jogo na CPU, e nenhuma otimização de GPU mexe nisso. Separar no relatório: tempo do jogo, tempo da camada e tempo da GPU. Em Intel, contar também as instruções Zen 2 emuladas (H9).

---

## 6. Matriz de testes

Ordem: do maior ganho esperado e menor risco para o menor. Cada teste muda **uma** coisa em relação ao T-00. Placa: **A** = RX 550, **R** = RTX, **T** = todas.

### Bloco 0: baseline e ambiente (obrigatório)

| ID | O quê | Como | Métrica | Placa |
|---|---|---|---|---|
| T-00 | Baseline | Preset escolhido pela sonda (`gambiarra-cli preset show`), sem nenhuma variável extra; 3 corridas de 120 s no `world` | Mediana e p99 do quadro, VRAM, RAM privada, memória compartilhada, cópia CPU→placa (log), degrau | T |
| T-01 | Paginação | PerfMon durante 60 s do T-00 | `Page Faults/sec`, `Pages Input/sec`, `% Usage` do pagefile | T |
| T-02 | Largura do PCIe | GPU-Z → Bus Interface, com carga (botão "?" → *render test*) | `PCIe x? a.b` real × máximo | T |
| T-03 | Ambiente Windows | HAGS, plano de energia, `Get-MMAgent`, pagefile, driver | Registro no relatório | T |

### Bloco 1: memória nativa (Frente 1)

| ID | Hipótese | Interruptor | Passa se | Desfazer | Placa |
|---|---|---|---|---|---|
| T-10 | Zero cópia da memória privada (H14, 5.3) | `GAMBIARRA_INPLACE=1`, depois `=2` (nunca `=2` com `GAMBIARRA_LATE_WAIT=1`); censo à parte com `GAMBIARRA_INPLACE_PROBE=1` | −5 ms ou mais na mediana, imagem e *draws* iguais; o censo traz MB abríveis por tipo e o veredito do driver | Tirar a variável | T |
| T-11 | Os alvos de render acompanham a resolução? (5.4) | `GAMBIARRA_RENDER_SIZE=1280x720`, depois `=640x360` | Medida: MB de alvos de render na contabilidade nos dois casos | Tirar | A |
| T-12 | Janelas de 1 MiB (N2, H6) | `GAMBIARRA_WINDOW_KB=1024` | RAM das janelas cai ≥ 500 MB sem piorar o p99 > 5% | Tirar | T |
| T-13 | Sem *view* reaproveitada (controle) | `GAMBIARRA_SECTION_WINDOW=0` | Confirma que o padrão é melhor; se não, inverter o padrão | Tirar | T |
| T-14 | Janelas na VRAM via ReBAR | `GAMBIARRA_WINDOWS_BAR_MB=1800` | Memória compartilhada cai; quadro melhora; log sem `supported=false` | Tirar | R |
| T-15 | Memória por endereço limitada na placa | `GAMBIARRA_MEMORY_CARD_MB=1024` (A) / padrão (R) | Na A: menos VRAM estourada, sem piorar o quadro > 5% | Tirar | A |
| T-16 | Upload pelo heap do processo (controle) | `GAMBIARRA_UPLOAD_LOW=0` | Confirma o padrão (ou mostra leitura errada como zeros) | Tirar | T |

### Bloco 2: texturas (Frente 2)

| ID | Hipótese | Interruptor | Passa se | Desfazer | Placa |
|---|---|---|---|---|---|
| T-20 | Quem reconstrói a imagem em resolução menor? (3.1) | `GAMBIARRA_RENDER_SIZE=1280x720` | Descrever (sem captura da arte do jogo) se há reconstrução temporal ou só esticamento; procurar no log o passo do upscaler | Tirar | T |
| T-21 | Tudo fica em BCn? (3.2) | Contabilidade da placa | MB por formato DXGI; **zero** texturas do jogo em RGBA quando a origem é BC | — | T |
| T-22 | Limite de mip automático | `GAMBIARRA_TEXTURE_MAX=auto` | VRAM abaixo de 100% do orçamento na A; quadro não piora | Tirar | A |
| T-23 | Custo do *detile*/hash em `texture.rs` | Log de tempos por envio | ms de CPU por quadro gastos em detile + hash | — | T |
| T-24 | Custo da emulação de mesh (5.7) | `GAMBIARRA_MESH_EMULATION=0` × padrão, mesmo trecho | ms de GPU atribuídos à emulação (o mundo some sem ela; medir no trecho de carregamento comum aos dois) | Tirar | A |
| T-25 | Níveis sob demanda | `GAMBIARRA_LEVELS_ON_DEMAND=1` × `0` | VRAM de cópias cai ≥ 1 GB; sem textura faltando por mais de 2 s | Voltar ao preset | T |
| T-26 | Capacidades de streaming | `CheckFeatureSupport`: TiledResourcesTier, SamplerFeedbackTier, `GPUUploadHeapSupported` | Tabela por placa no relatório | — | T |

### Bloco 3: "forçar mega" (Frente 3)

| ID | Hipótese | Interruptor | Passa se | Desfazer | Placa |
|---|---|---|---|---|---|
| T-30 | Placa acordada | `GAMBIARRA_CARD_AWAKE=1` | Mediana do quadro cai ≥ 10% (base: 30 → 38–40 ms medidos no replay) | Tirar | T |
| T-31 | Plano de energia e "Desempenho máximo" no driver (usuário aplica) | — | Diferença de quadro registrada com T-03 | Usuário desfaz | T |
| T-32 | Overclock de VRAM (usuário aplica, F1) | — | Ganho < 5% confirma F1; artefato ou travamento = abortar e desfazer na hora | Usuário desfaz | A |
| T-33 | Pools de reuso (controle) | `GAMBIARRA_TEXTURE_POOL=0`, `GAMBIARRA_SCRATCH_POOL=0` (um por vez) | Confirmam o padrão; medem quanto cada um economiza | Tirar | T |
| T-34 | Listas nunca resetadas | Contar listas vivas e nunca resetadas aos 60, 300 e 600 s | Se crescem sem parar, é vazamento (relacionado a H5) | — | T |
| T-35 | Páginas grandes (F2) | Só depois que T-01 mostrar a RAM sem paginação | Proposta de código, não teste de variável: não há interruptor hoje | — | T |

### Formato do resultado de cada teste

```
ID: T-xx
Placa / driver / Windows / build do motor (commit):
Preset + variáveis exatas:
Degrau alcançado:
Quadro (mediana / p99) — baseline × teste:
VRAM / RAM privada / compartilhada — baseline × teste:
Veredito: passou | não passou | inconclusivo (por quê)
Log: caminho do arquivo (sem dados do jogo)
```

Resultados que passam viram **receita** (R-00x). Os que não passam vão para **Não funciona**. Os inconclusivos viram ou atualizam uma **hipótese** (seção 7).

---

## 7. Plano das futuras abas do site (não criar agora)

Três páginas novas na barra lateral **Pesquisa** (`docs/.vitepress/config.mts`, array `pesquisa`), no estilo das páginas de estudo atuais (tabelas com selo de evidência Medido / Inferido / Suposição):

| Página | Conteúdo | Vem das seções |
|---|---|---|
| `docs/estudos/nativo-memoria.md`, "De emulador para nativo" | Tabela de destinos (2.1), alavancas do motor (2.2), bloqueios do H14 (5.3), paginação (5.1), PCIe (5.2), resultados de T-10…T-16 | 2, 5.1–5.3 |
| `docs/estudos/texturas.md`, "Texturas: upscaling, BCn, mips" | 3.1–3.4, alvos de render fixos (5.4), emulação de mesh (5.7), resultados de T-20…T-26 | 3, 5.4, 5.7 |
| `docs/estudos/frequencia-memoria.md`, "Clock e reuso de memória" | 4.1–4.4, ambiente Windows (5.5), resultados de T-30…T-35 | 4, 5.5 |

Junto:

- **Hipóteses** (`docs/estudos/hipoteses.md`): acrescentar N1–N3, F1 e F2 na Tabela 15, com estado "aberta".
- **Receitas:** cada teste que passar vira `docs/funciona/r-0xx-*.md` no modelo das existentes (o que resolve, testado em, passo a passo, resultado esperado, como conferir, como desfazer) e entra em `dados/receitas.json`.
- **Preset:** atualizar o `amd-gcn-no-mesh.toml` do motor (5.6). Isso fica no repo do motor, não no site.
- **Ordem:** publicar as páginas só **depois** dos primeiros resultados do Bloco 0 e do Bloco 1, para nascerem com dados medidos e não só com suposições.

---

## 8. Referências públicas

- DirectX-Headers (`d3d12.idl`): `OpenExistingHeapFromAddress`, `OpenExistingHeapFromAddress1` (`ID3D12Device13`), `OpenExistingHeapFromFileMapping` (`ID3D12Device3`), `D3D12_HEAP_TYPE_GPU_UPLOAD`, `D3D12_FEATURE_D3D12_OPTIONS16`. https://github.com/microsoft/DirectX-Headers
- Microsoft Learn, Direct3D 12: *Reserved (tiled) resources*, *Sampler Feedback*, *Memory aliasing and data inheritance*, `SetStablePowerState`.
- DirectX Developer Blog: *Agility SDK 1.613 — GPU Upload Heaps*.
- GPUOpen: FidelityFX Super Resolution 1/2/3 (MIT). https://gpuopen.com/fidelityfx-superresolution/
- Microsoft Learn: *Large-Page Support* (`MEM_LARGE_PAGES`, `SeLockMemoryPrivilege`).
- Xbox-GDK público (MIT): `XMem`, `GameInput.h`, `XUser.h`.
- Motor: `crates/gambiarra-gpu/src/{inplace,memclass,shadow,watch,tiles,pool,texture,residency,upload,memory,fence}.rs`, `host/awake.rs`, `crates/gambiarra-formats/src/bcpack.rs`, `crates/gambiarra-hle/src/modules/xmem.rs`, `crates/gambiarra-loader/src/windows.rs`, `crates/gambiarra-core/src/preset.rs`, `configs/presets/amd-gcn-no-mesh.toml`.
- Academy: `docs/estudos/memoria.md`, `docs/estudos/hipoteses.md`, `docs/funciona/r-003…r-005`, `docs/nativo/por-que.md`, `docs/nativo/arquitetura/memoria.md`.
