# Native: portar em vez de emular

Esta seção reúne **tudo que já foi mapeado com o Ghidra** do título de Xbox
Series, com o objetivo de rodá-lo como um **jogo de PC nativo** — não um
emulador. É a virada de estratégia: em vez de fingir ser o hardware do console
e copiar a memória única dele entre a RAM e a VRAM (o que a camada de
compatibilidade faz), o código x86-64 do jogo roda direto e **as APIs do
console são substituídas por um motor D3D12 de PC de verdade**.

> **Nada do jogo entra no repositório.** Só publicamos **endereços (RVA relativos
> à base `0x140000000`), hashes, nomes nossos e descrições**. Zero bytes, zero
> código descompilado, zero shaders ou texturas extraídas.

<NativoPainel />

## Por que nativo

A emulação bateu em muros reais na RX 550 (speckle de textura, tela cinza de
loading, 2 GB de VRAM). O caminho nativo é mais limpo **e já foi mais longe**:
ele renderizou a **primeira imagem certa do jogo de verdade** — o fundo e o
texto **"SELETOR DE CONTA (Y)"** — sem a sobrecarga da emulação de hardware.

| Ponto | Emulação | Nativo |
|---|---|---|
| Memória gráfica | Memória única do console copiada RAM↔VRAM, sombras, janelas, vigia de escrita | Recursos D3D12 nativos: `DEFAULT`/`CreatePlacedResource`/`CreateReservedResource` em VRAM, anéis `GPU_UPLOAD`/`UPLOAD` explícitos, `READBACK` só onde há leitura comprovada |
| Endereço da placa | Igual ao da CPU (como no console) | Endereço próprio (`GetGPUVirtualAddress()` de 64 bits); os remendos traduzem onde o jogo faz aritmética com endereço |
| Cerca (fence) | Valor em RAM movido pela camada | `ID3D12Fence` real do Windows |
| Listas e barreiras | ~210–303 listas/quadro, `UAVBarrier(NULL)` globais, ~30 envios síncronos | Agrupadas no envio, `BarrierGroups` reais, zero envios síncronos |
| Shaders | Tradutor com proteções de emulação de 64 faixas | `crates/shaders` **100% do zero** (decodificador RDNA2 + RI próprios) |

## Resultados já medidos

Mesmo antes da troca completa, as correções do raciocínio nativo, aplicadas
dentro da camada de emulação, já deram dois ganhos dramáticos e medidos:

- **5,5–7,4× menos tempo de comando de GPU** só por parar a repetição
  desnecessária de reidratação de ray tracing (de 201–272 ms/quadro para
  35–37 ms/quadro).
- **6,5× menos listas de comando por quadro** (de ~220 para ~34) ao juntá-las
  corretamente, com a ocupação útil da placa subindo de 16–23% para 46–67%.

Detalhe completo em [Tudo que foi mapeado](/nativo/mapeado#9-resultados-medidos-os-dois-números-mais-fortes).

## Como funciona (em fatias verificáveis)

Cada fatia tem um **portão offline** (validado sem abrir o jogo, com `cargo
test` e um executável sintético) e um **critério objetivo de "pronta quando"**.

1. **Carregador** (1a–1b) — lê o PE, carrega o exe e as DLLs do título, TLS, `.pdata`.
2. **Sistema de PC** (1c–1d) — arquivos `G:`/`T:`, `xmem`, rede **bloqueada**, `XCRDAPI`, áudio, entrada, layout de textura.
3. **D3D12.X registrador** (1e) — as 16 interfaces COM do console no layout novo.
4. **Primeiro quadro** (2) — `ID3D12Device`, janela, `IDXGISwapChain3` atrás do `PresentX`, limpar a tela.
5. **Recursos nativos na VRAM** (3) — pools reais, os **3 remendos no exe**, base mínima visual (menus).
6. **Listas agrupadas + cerca do Windows** (4) — o mundo aparece.
7. **Shaders NVIDIA/AMD do zero** (5) — RDNA2 → DXIL, cache compilado.
8. **Streaming nativo** (6) → **Upscaler** (7) → **Ray tracing DXR** (8).

## Os três remendos no jogo (com conferência)

Só existem **três** pontos onde o código do jogo assume a memória única do
console. Cada remendo confere o **SHA-256 de todas as funções envolvidas antes
de tocar em qualquer byte**; se divergir, não grava nada, registra o RVA e os
hashes e encerra limpo. Detalhe em [Tudo que foi mapeado](/nativo/mapeado) e o
porquê de cada escolha em [Decisões de arquitetura](/nativo/decisoes).

## Como o projeto se corrige

A regra mais importante do projeto — **tudo escrito do zero**, nada portado
de outro código — nasceu de um erro encontrado e corrigido, e o processo se
repetiu outras vezes. Ver [Auditorias e correções](/nativo/auditorias) para a
história completa (inclui um achado sério que voltou a aparecer e foi
corrigido de novo).

## Estado atual

- **Fatias 0 a 3** concluídas no desenho; a **primeira imagem real** saiu.
- **Bloqueio atual:** a rodada seguinte (fatia3-24) **removeu o dispositivo da
  placa** (`0x887A0005`) logo no começo — provável suspeito: o novo *readback*
  de 3 pontos imediatamente antes do `Present`. Ver [O que falta
  mapear](/nativo/a-mapear).

## Re-escopo para a RX 550 (AMD)

O plano original mira uma **RTX 5060 Ti 16 GB** (NVIDIA): shaders RDNA2 → NVIDIA,
**DLSS**, **DXR em RT Cores**, e streaming abaixo de 85% de 16 GB. A máquina do
estudo é uma **RX 550 (AMD GCN4/Polaris, 2 GB, sem mesh shaders, sem RT cores)** —
o oposto. No alvo RX 550:

- **Shaders:** RDNA2 → **GCN4** (não NVIDIA).
- **Ampliação:** **FSR** no lugar do DLSS (sem NVIDIA).
- **Ray tracing:** por software ou fora (sem RT Cores).
- **VRAM:** menus e cenas pequenas (a "cela") são viáveis; **a cidade completa
  provavelmente não cabe em 2 GB**.

O **mapeamento do Ghidra é o mesmo** independente da placa (é o código do jogo);
muda só o alvo de geração e os limites de hardware.
