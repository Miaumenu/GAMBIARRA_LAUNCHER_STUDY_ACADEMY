# Decisões de arquitetura (ADRs)

Cada decisão importante do RKP-Nativo vira um **ADR** (registro de decisão):
o problema medido, as alternativas e por que a escolha venceu. São 12 até agora.

## 0001 — Por que um projeto separado

Motivado por uma medição de 28/11 na própria emulação: corrigir a reidratação
de raios cortou ~5× o trabalho de shader, mas o **FPS continuou em 6–12**;
juntar 217 listas em 33 também não mudou o FPS. Conclusão: o limite é a
**estrutura da emulação em si**, não um shader específico. Decisão: criar o
RKP-Nativo — repositório novo, mesma licença (GPL-3.0-or-later), onde o jogo
roda nativo no x86-64 do PC, recursos ficam em VRAM com upload explícito, sem
cópia de memória única. Alternativas descartadas: motor nativo *dentro* do
launcher de emulação (herdaria a estrutura) e recompilação estática (não
resolve o lado gráfico).

## 0002 — Carregador PE (histórico, substituído pelo 0006)

Primeira abordagem ao TLS: 16 *thunks* + reescrita de **53.246 ocorrências**
de `mov r64, gs:[0x58]`. **Abandonada** por violar a regra de integridade
(reescrever código do jogo sem necessidade). Ficou documentado o que *não*
remendar: o carregador PE normal (seções, relocações, IAT, `.pdata`) nunca é
"remendo".

## 0003 — Tudo do zero (regra vigente)

Motivada por uma auditoria (ver [Auditorias](/nativo/auditorias)) que achou
**cópia traduzida** de outro projeto em `crates/formatos`. Regra: **todo
crate 100% do zero**; proibido portar/adaptar/consultar código de outro
projeto, **inclusive para comparar resultados em teste**. Base permitida:
especificação pública oficial, Ghidra, `docs/conhecimento`. Todo remendo
exige RVA + SHA-256 esperado da função inteira.

## 0004 — Exceção: `addrlib` da AMD como especificação

Aprovada para o **tiling GFX10** apenas: a `addrlib` publicada pela própria
AMD (parte do driver PAL open-source) conta como especificação oficial,
**só leitura**. Proibido copiar função/estrutura/comentário; equações de bits
derivadas em código próprio. Fonte citada no código com o caminho exato do
repositório da AMD no GitHub.

## 0005 — FFmpeg como biblioteca dinâmica

O áudio usa **Opus** e **XMA2**. O decodificador WMA Pro nativo do Windows
Media Foundation foi testado contra o bitstream XMA2 real e **falhou**
(`MF_E_INVALIDMEDIATYPE`; com o formato WMA3 aceitou entrada mas devolveu
0 bytes de PCM). Sem decoder nativo compatível no Windows. Decisão: FFmpeg
**só como DLL dinâmica externa** (variante LGPL-shared), carregada em runtime
via `RKP_FFMPEG_DIR`, ponte FFI escrita à mão, zero código-fonte copiado.
Pacote usado: `n8.1.3-1004-g8524289d26` (SHA-256 registrado no ADR).

## 0006 — TLS sem remendo de código

Substitui o ADR 0002. Achado no Ghidra: o executável acessa
`TEB->ThreadLocalStoragePointer[0]` (slot 0) em **17.845 pontos**, 8.216
funções — sem nunca ler `_tls_index`. Solução: o `.exe` do RKP é um
**iniciador mínimo `#![no_std]`**, cuja própria seção `.tls` reserva 64 KiB
no slot 0 (que o Windows atribui ao executável principal); um callback
`.CRT$XLB` copia o modelo `.tls` do jogo para esse slot a cada thread nova.
Toda a lógica Rust mora em `rkp_nucleo.dll`, carregada depois, com slot TLS
próprio — **nenhuma instrução do jogo é alterada**.

## 0007 — Alinhamento de 2 MiB no `XMemVirtualAlloc`

7 chamadas de alocação antes de um crash `0xC0000005`. O jogo reserva com o
bit `MEM_LARGE_PAGES`, mas a implementação passava `Alignment=0` (só 64 KiB).
Decisão: alinhar a 2 MiB quando o bit de página grande estiver presente.

## 0008 — Heap de descritores via `XMemAlloc`, GPU == CPU

O jogo chama `__XMemAllocationHooks__` **antes** de `CreateDescriptorHeap`
quando quer posicionar num endereço específico, e depois confere que
`GetCPUDescriptorHandleForHeapStart()` bate com esse endereço. Decisão:
alocar pelo mesmo gancho e devolver `base_cpu == base_gpu` (deslocamento
zero, sem cópia).

## 0009 — Janela Win32 em thread dedicada

A janela era criada na thread de inicialização do jogo, que **não tem bomba
de mensagens** no console — o Windows marcava "Não está respondendo" após
5 s. Decisão: thread dedicada `rkp-janela` rodando o laço de mensagens.

## 0010 — Contabilidade do console vs. recurso real

O jogo estourou o orçamento de memória do Series S porque a resposta contava
profundidade+estêncil como **8 bytes/pixel**, quando o PC usa os 2 planos
RDNA2 reais (4+1 bytes). Regra central: uma "resposta de contabilidade"
(aritmética só para o jogo fechar as contas, "como o console daria") **nunca
pode gerar trabalho** num recurso real do PC — são coisas separadas,
calculadas uma vez e cacheadas.

## 0011 — Memória crua do jogo direto na placa

No console, CPU e GPU compartilham a memória; no PC, são duas. Medido: o pool
**"Game Virtual"** (1.162 MiB) responde por **100% dos acertos** de
`IASetVertexBuffers`/`IASetIndexBuffer` — é geometria de verdade. Decisão:
abrir esse pool via `ID3D12Device3::OpenExistingHeapFromAddress` sobre a
própria alocação do XMem + `CreatePlacedResource` posicionado: **zero cópia**,
a GPU lê pelo PCIe. Exige `ALLOW_CROSS_ADAPTER` (consequência: sem UAV nesses
buffers). Limite: `XboxBvhBuilder.dll` recusa endereços `≥ 2^40`.

## 0012 — Heap de descritores na própria placa

Desenhos da "tela 1" (ver [Tudo mapeado](/nativo/mapeado)) dependem de dados
que o jogo grava **dentro** da memória do heap de descritores (CBVs inline).
O Ghidra provou que o jogo reserva um único *placeholder* de 185 MiB e o
corta em 5 sub-áreas. Decisão: trocar por uma alocação contígua `VirtualAlloc2`
e abrir cada sub-área via `OpenExistingHeapFromAddress` + `CreatePlacedResource`.
**Validado:** 38 MiB mapeados, 0 falhas, todos os `PSO_CBV` na faixa certa.
