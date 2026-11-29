# Diário da sessão: da emulação à virada nativa (28–29/11/2026)

Registro completo de uma sessão longa de trabalho, na máquina de estudo
(**RX 550**, 2 GB), que começou tentando consertar a camada de **emulação**
(GambiarraLauncher) e terminou na decisão de **portar o jogo de forma nativa**
(RKP-Nativo). Tudo em endereços/descrições, sem bytes do jogo.

---

## 1. O "3D branco/preto" era, na verdade, speckle de textura

O sintoma relatado — *"o 3D fica branco, às vezes preto, não aparece nada"* —
foi reenquadrado com **capturas reais dos render targets em gameplay** (pico de
~16.800 draws no bayou):

- **Depth (`f19`): limpo** → geometria e posições perfeitas. Isso derruba
  mesh/barycentrics como causa (a emulação de `SV_Barycentrics` também foi
  verificada e está matematicamente correta).
- **HDR (`f10`): quase preto, mas limpo** → a cena existe, só escura.
- **Color/present (`f28`/`f87`): a cena + um speckle rainbow por-pixel** que
  **nasce na sombreação base** e piora até o present.

**Descartado com evidência:** mesh/barycentrics, decode BC (os menus usam o mesmo
decode e renderizam perfeitos), lux/exposição (cena com luminância ~0,3 e
exposição ~1,5 — não é amplificação de preto), composite (`over` premultiplicado
correto), descritor nulo (lê 0), e **residência de textura** (render 640×360
continuou 24% de speckle; só ~6% das texturas não-residentes vs 24% de ruído).

## 2. A ferramenta que achou o ruído de verdade

Em vez de testar um switch por run, foi construída uma **ferramenta de perfil
numérico por render target** (`GAMBIARRA_TARGET_STATS`): reaproveita o readback
do dump e calcula, por canal, min/max/média + contagem de NaN/Inf/negativos/
saturados + fração de "lixo". Num único run ela revelou:

- Buffers float intermediários de **redução/motion** cheios de **não-finito**:
  `R32_FLOAT` (320×180 e 160×90) **~100% NaN**; `R16G16_FLOAT` (427×240) até
  **49% Inf**.
- O **HDR principal é finito** (0..278) → o NaN **nasce nessas passagens de
  redução/post**, propaga pro color, e o tonemap transforma em lixo finito.

A ferramenta foi depois ensinada a **nomear o passe** (o programa do título) que
escreve cada target.

## 3. A tela cinza (loading infinito, 30 fps)

Um segundo sintoma apareceu: **cinza com spinner infinito a 30 fps**, sem 3D —
não é render, é a **lógica de carregamento travada** esperando um gate. Para
achá-lo sem chutar, foram adicionadas sondas:

- `GAMBIARRA_HOT_IMPORTS` — perfil dos imports não-implementados mais chamados.
- `GAMBIARRA_PENDING_ASYNC` — lista, pelo **nome** (`XAsyncBegin.identityName`),
  as operações async em voo que nunca completam.

Um **laço de caça** reproduziu o travamento. Resultado: **0 imports
não-implementados** e **0 async pendentes** no estado travado; dstorage e
shaders **idênticos** a um run que carregou; o lock de save ocorre mas **não é
fatal**. Conclusão: o gate é código implementado/corrida — difícil de fechar na
emulação.

## 4. Ferramentas construídas nesta sessão (emulação)

- `GAMBIARRA_TARGET_STATS` — perfil numérico por render target (+ nome do passe).
- `GAMBIARRA_HOT_IMPORTS` — imports não-implementados quentes.
- `GAMBIARRA_PENDING_ASYNC` — async pendentes por nome.
- `GAMBIARRA_COMPOSE_MARK` — marca não-finito no compose (mostrou que, no fim, o
  lixo já é **finito**).

E um plano de **50 hipóteses** do speckle + **50 da tela cinza**, publicado no
site, que só cresce — nunca remove.

## 5. A virada: portar em vez de emular (RKP-Nativo)

A emulação bate em muros reais na RX 550. A decisão: **rodar o jogo como um jogo
de PC nativo** — o código x86-64 roda direto e as APIs do console viram um motor
D3D12 de PC de verdade, sem copiar a memória do console. O projeto **RKP-Nativo**
já existia e **foi mais longe que a emulação**: renderizou a **primeira imagem
real** do jogo (a tela "SELETOR DE CONTA"). Ver [Visão geral](/nativo/) e
[Tudo que foi mapeado](/nativo/mapeado).

- **Re-escopo para a RX 550:** o plano do RKP mira uma RTX 5060 Ti 16 GB (shaders
  → NVIDIA, DLSS, DXR). Na RX 550 (AMD GCN4, 2 GB, sem mesh, sem RT): shaders →
  **GCN4**, **FSR** no lugar do DLSS, RT por software/fora, e a cidade completa
  provavelmente não cabe em 2 GB.
- **Mapeamento:** a engenharia reversa (Ghidra) é feita na máquina da RTX; na
  máquina de estudo só há o código e os docs. Foi consolidado tudo que já estava
  mapeado e montada a **lista-mestra do que falta** (ver [O que falta](/nativo/a-mapear)).
- **Itens [PE] feitos aqui** (dumpbin, leitura passiva): seções confirmadas,
  `.pdata` ≈ 299 mil entradas, o exe exporta só `__XMemAllocationHooks__`, sem
  tabela de delay-import, e a identidade do build (PDB GUID) — detalhes em
  [Tudo que foi mapeado](/nativo/mapeado).

## 6. Onde estamos

- A **seção Nativo** do site reúne o que foi mapeado e o que falta.
- A emulação segue como base de medição e comparação; o nativo é a frente nova.
- Próximo: os itens **[Ghidra]** (semântica de função) dependem da máquina da RTX;
  os **[projeto]** (implementar o já-mapeado) e **[PE]** rodam na máquina de
  estudo; os **[jogo]** precisam do título rodando.
