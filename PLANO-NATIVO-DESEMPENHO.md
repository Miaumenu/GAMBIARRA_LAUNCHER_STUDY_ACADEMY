# Plano: nativo e desempenho

**Data:** 29/11/2026 · **Motor:** GambiarraLauncher · **Estudo de base:** [`ESTUDO-NATIVO-DESEMPENHO.md`](ESTUDO-NATIVO-DESEMPENHO.md) · **Emulação de memória (alvos A–D):** [`ESTUDO-TIRAR-EMULACAO.md`](ESTUDO-TIRAR-EMULACAO.md)

Este é o plano de ação. O estudo explica o porquê de cada item e traz a matriz de testes completa (T-00…T-35). Aqui fica **o que fazer, em que ordem e quando parar**.

---

## Objetivo

Deixar o motor mais **nativo** (cada dado morando onde quem o usa mais está, sem cópia por quadro) e mais **rápido**. Meta do projeto: 30 fps reais em todo hardware possível.

Três frentes:

1. **De emulador para nativo:** RAM ↔ VRAM, trocar a memória emulada por memória nativa do PC.
2. **Texturas ("HLSS"):** upscaling, compressão BCn, shaders de textura, streaming de mips.
3. **"Forçar mega":** travar o clock, overclock da VRAM, reusar memória, páginas grandes.

## Ponto de partida (medido)

- RX 550: VRAM a **176%** do orçamento; **7,4 GB** de RAM lidos pela GPU pelo PCIe; **15,9 GB** privados com **456 MB livres**; **61–173 ms/quadro** de cópia CPU → placa.
- RTX 3060 Ti: GPU ~38 ms de um quadro de ~71 ms. Medido com o motor de referência, não com o GambiarraLauncher.
- **Conclusão:** o gargalo é dado indo e voltando, não a GPU calculando.

---

## Regras (valem para todas as etapas)

- Só fontes públicas; nada do jogo no repositório; rede desligada.
- **Um interruptor por vez**, sempre contra o baseline (T-00).
- FPS só a partir do degrau `world`.
- Overclock e mudanças no Windows: o dono do PC aplica; a IA só mede.
- Cada resultado vira receita (passou), "Não funciona" (não passou) ou hipótese (inconclusivo).

---

## Etapas

### Etapa 0: medir o chão (antes de otimizar qualquer coisa)

| Teste | O quê | Por que primeiro |
|---|---|---|
| T-00 | Baselines B-limpo e B-oficial, 3 × 120 s no `world` cada | Tudo é comparado com eles |
| T-01 | Paginação (PerfMon) | Com 456 MB livres, o disco pode estar no quadro. Se estiver, a prioridade é RAM, não GPU |
| T-02 | Largura real do PCIe (GPU-Z, com carga) | Define o teto dos 7,4 GB lidos pela GPU |
| T-03 | Ambiente Windows (HAGS, energia, pagefile, driver) | Sem isso, os resultados não são comparáveis |

**Atenção: existem dois baselines possíveis.** O `GambiarraLauncher.cmd` do motor define **21 variáveis `GAMBIARRA_*`** antes de rodar (com `if not defined`), entre elas `GAMBIARRA_CARD_AWAKE=1`, `GAMBIARRA_LEVELS_ON_DEMAND=1`, `GAMBIARRA_TEXTURE_NO_WAIT=1` e `GAMBIARRA_UPLOAD_AHEAD=1`, e roda com `--console series-s`. O preset escolhido pela sonda soma outras. Por isso:

- **B-limpo:** `gambiarra-cli run <exe> --no-preset --console series-s --execute`, num terminal **sem nenhuma** variável `GAMBIARRA_*`. Mede o motor "cru".
- **B-oficial:** o `GambiarraLauncher.cmd` como é distribuído. Mede o que o usuário de fato roda.
- Medir **os dois**. Cada teste diz contra qual compara. T-25 e T-30 já estão **ligados** no B-oficial: lá, o teste é desligar (`=0`).
- **Higiene do ambiente:** antes de cada corrida, conferir que só as variáveis do teste estão definidas (`Get-ChildItem Env:GAMBIARRA_*`). Como o `.cmd` usa `if not defined`, uma variável que sobrou na sessão anterior **ganha** do padrão dele sem avisar.
- Guardar no relatório a saída de `gambiarra-cli config` (configuração resolvida) e `gambiarra-cli preset show` de cada corrida.

**Portão:** os dois baselines estáveis (variação ≤ 5% entre as 3 corridas de cada um), a lista exata de variáveis de cada um registrada e as quatro medidas feitas.

**Decisão:** se T-01 mostrar paginação pesada, a Etapa 1 vem antes de tudo. Se não, as Etapas 1 e 2 podem correr em paralelo, em máquinas diferentes.

### Etapa 1: memória nativa (Frente 1)

| Ordem | Teste | Interruptor | Ganho esperado |
|---|---|---|---|
| 1 | T-10 · zero cópia da memória privada (H14) | `GAMBIARRA_INPLACE=1`, depois `=2` | Maior fatia: o pool com 100% dos vertex/index buffers deixa de ser copiado |
| 2 | T-12 · janelas de 1 MiB (H6) | `GAMBIARRA_WINDOW_KB=1024` | Até ~1 GB a menos de RAM |
| 3 | T-11 · alvos de render × resolução | `GAMBIARRA_RENDER_SIZE` | Decide se renderizar menor economiza VRAM |
| 4 | T-15 · memória por endereço limitada | `GAMBIARRA_MEMORY_CARD_MB` | Menos VRAM estourada na RX 550 |
| 5 | T-14 · janelas via ReBAR | `GAMBIARRA_WINDOWS_BAR_MB` | Só RTX/RDNA 2+ |
| 6 | T-13, T-16 · controles | `GAMBIARRA_SECTION_WINDOW=0`, `GAMBIARRA_UPLOAD_LOW=0` | Confirmar os padrões |

**Trabalho de código que sai desta etapa** (no repo do motor, só depois dos resultados):

1. Usar o `memclass.rs` para **decidir** onde a memória fica, não só para medir. O pool write-combined (1.277 MB) vai para a placa sem cópia de volta.
2. Cortar a cópia de volta das janelas sem escrita da GPU (N1: ~40–60 ms/quadro esperados).
3. Resolver os dois bloqueios do H14: páginas travadas × vigia de escrita; seção `SEC_RESERVE` no `xmem`.
4. Fechar a H17 (falso alarme de escrita da GPU em `shadow.rs`).

**Regras de memória nativa.** Memória nativa não é "trocar RAM por VRAM". Toda mudança desta etapa precisa responder, por escrito, a seis perguntas antes de entrar:

| Propriedade | Pergunta | Se errar |
|---|---|---|
| Quem escreve e quem lê | Medido (`memclass`, censo de escrita), não suposto? | Dado velho ou cópia de volta faltando |
| Coerência de cache | A CPU lê esse heap? `UPLOAD`/`GPU_UPLOAD` são write-combined: leitura lenta, e `_mm_sfence` antes do envio | Leitura lenta escondida; escrita que não chegou |
| Sincronização | Qual cerca protege a reescrita? (o jogo mantém no máximo 2 quadros em voo) | A CPU sobrescreve o que a GPU ainda lê: corrupção intermitente |
| Estado do recurso | `UPLOAD` fica em `GENERIC_READ` e não aceita transição; aliasing pede barreira de aliasing | Erro do debug layer ou lixo na tela |
| Residência | Cabe no orçamento (`QueryVideoMemoryInfo`)? O que acontece quando o Windows despeja? | Travadas, `0x887A0005` |
| Ciclo de vida | Quem libera, e quando? O heap aberto sobre a memória do jogo **trava** as páginas (`VirtualProtect`/`VirtualFree` falham) | Vazamento, ou o jogo falha ao liberar |

Validação obrigatória de cada mudança: debug layer do D3D12 + GPU-based validation numa corrida curta; zero erros novos; comparar contagem de *draws* e hash de alguns alvos de render (sem guardar a imagem) contra o baseline.

**Portão:** quadro e RAM melhores que o baseline, sem regressão de imagem nem erro novo de validação; cada mudança com interruptor para desligar.

### Etapa 2: texturas (Frente 2)

| Ordem | Teste | Interruptor | Ganho esperado |
|---|---|---|---|
| 1 | T-21 · tudo fica em BCn? | Contabilidade por formato | Uma textura descompactada para RGBA ocupa 8× mais |
| 2 | T-22 · limite de mip automático | `GAMBIARRA_TEXTURE_MAX=auto` | VRAM abaixo de 100% na RX 550 |
| 3 | T-25 · níveis sob demanda | `GAMBIARRA_LEVELS_ON_DEMAND=1` × `0` | ≥ 1 GB de VRAM de cópias |
| 4 | T-20 · quem reconstrói a imagem em resolução menor | `GAMBIARRA_RENDER_SIZE=1280x720` | Decide se vale plugar o FSR 2/3 |
| 5 | T-23 · custo do detile/hash | Log de tempos | ms de CPU escondidos por quadro |
| 6 | T-24 · custo da emulação de mesh | `GAMBIARRA_MESH_EMULATION=0` × padrão | Quanto da GPU da RX 550 vai para a emulação |
| 7 | T-26 · capacidades de streaming | `CheckFeatureSupport` | Tabela por placa (tiled, sampler feedback, ReBAR) |

**Trabalho de código que sai desta etapa:**

1. Se T-20 mostrar que não há reconstrução: plugar FSR 2/3 de PC (MIT) no ponto onde a DLL de upscaler do console era chamada. FSR 1 como opção barata para a RX 550.
2. Se T-11 mostrar alvos fixos: achar onde o título dimensiona os alvos de render (Ghidra, só RVAs) e estender o remendo de `GAMBIARRA_RENDER_SIZE`.
3. Se T-21 achar RGBA: corrigir o caminho que descompacta.
4. Estudar viés de LOD nos samplers como alternativa mais suave ao corte de mips.

**Portão:** VRAM da RX 550 dentro do orçamento no `world`, sem textura faltando por mais de 2 s.

### Etapa 3: clock e reuso (Frente 3)

| Ordem | Teste | Interruptor | Ganho esperado |
|---|---|---|---|
| 1 | T-30 · placa acordada | `GAMBIARRA_CARD_AWAKE=1` | ≥ 10% na mediana (30 → 38–40 ms medidos no replay) |
| 2 | T-34 · listas nunca resetadas | Contagem aos 60/300/600 s | Achar vazamento (H5) |
| 3 | T-33 · pools de reuso (controle) | `GAMBIARRA_TEXTURE_POOL=0`, `GAMBIARRA_SCRATCH_POOL=0` | Quanto cada pool economiza |
| 4 | T-31 · energia/driver (usuário aplica) | — | Registrar |
| 5 | T-32 · overclock de VRAM (usuário aplica) | — | Esperado < 5% (F1); abortar em qualquer artefato |
| 6 | T-35 · páginas grandes | Proposta de código | Só depois de a RAM parar de paginar |

**Trabalho de código que sai desta etapa:**

1. Se T-30 passar: ligar `GAMBIARRA_CARD_AWAKE` por padrão nos presets em que ganhou.
2. Reusar ou soltar as listas nunca resetadas.
3. *Slab allocator* para as 1,26 mi alocações pequenas.
4. **Não usar** `SetStablePowerState` (trava no clock base, mais lento).

### Etapa 4: consolidar

1. **Atualizar o preset `amd-gcn-no-mesh.toml`** (repo do motor): hoje diz que o mundo nunca renderiza; ligar `GAMBIARRA_MESH_SCRATCH_MB=32` e a resolução que passar nos testes.
2. **Receitas novas** em `docs/funciona/` + `dados/receitas.json` para cada teste aprovado.
3. **Hipóteses N1–N3, F1, F2** na Tabela 15 de `docs/estudos/hipoteses.md`, com o estado medido.
4. **Bloco "Ambiente Windows"** obrigatório no modelo de relatório (`docs/colaborar/arquivos.md`).

### Etapa 5: abas do site (só com dados)

Publicar só quando houver resultados medidos das Etapas 0 e 1. Três páginas na barra lateral **Pesquisa** (`docs/.vitepress/config.mts`, array `pesquisa`):

| Página | Título | Fonte |
|---|---|---|
| `docs/estudos/nativo-memoria.md` | De emulador para nativo | Estudo §2, §5.1–5.3 + T-10…T-16 |
| `docs/estudos/texturas.md` | Texturas: upscaling, BCn, mips | Estudo §3, §5.4, §5.7 + T-20…T-26 |
| `docs/estudos/frequencia-memoria.md` | Clock e reuso de memória | Estudo §4, §5.5 + T-30…T-35 |

Estilo: o das páginas de estudo atuais, com selo de evidência (Medido / Inferido / Suposição) em cada número.

---

## Quem faz o quê

| Papel | Faz |
|---|---|
| IA testadora | Executa a matriz, preenche os relatórios no formato do estudo (§6), propõe o próximo teste |
| Dono do PC | Aplica overclock e mudanças no Windows; aprova mudanças de código |
| Repo do motor | Recebe as mudanças de código (cada uma com interruptor) e o preset atualizado |
| Repo Academy | Recebe receitas, hipóteses e, no fim, as três abas |

## Critério de "pronto"

- RX 550: VRAM dentro do orçamento no `world`, RAM sem paginação, quadro melhor que o T-00 e registrado.
- RTX: repetir no GambiarraLauncher os resultados que só existem com o motor de referência.
- Cada ganho com receita publicada e cada fracasso em "Não funciona".
- As três abas no ar, com números medidos.

## Riscos

| Risco | Mitigação |
|---|---|
| Duas mudanças juntas mascaram a causa | Um interruptor por vez; baseline no começo e no fim do dia |
| Overclock trava ou danifica | Só o dono aplica; abortar no primeiro artefato |
| Heap sobre a memória do jogo derruba o driver | Nunca `UpdateTileMappings` sobre ele; começar pela sonda (T-10) |
| Remendo de resolução em outra build | O motor já só escreve na build conhecida e avisa nas outras |
| Resultado de RTX tomado como do GambiarraLauncher | Marcar sempre qual motor mediu |
