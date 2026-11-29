---
title: "Roteiro e fatias"
description: "As 8 fatias do Native, o estado de cada uma e o que já foi entregue."
---

# Roteiro: o Native em fatias verificáveis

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

<NativoPainel secao="fatias" />

## Fatias já concluídas

| Fatia | O que ficou pronto |
|---|---|
| **0** | Esqueleto do workspace, docs, base de conhecimento |
| **1a** | Censo: 587/962 imports; guarda `.rkp-raiz`; `verificador` |
| **1b** | Carregador PE: TLS slot 0, `.pdata`, DLLs do título, trampolins |
| **1c–1d** | Sistema de PC: `G:`/`T:`, `xmem`, rede OFF, `XCRDAPI`, áudio, `xg_xs` |
| **1e** | D3D12.X registrador: 3 exports + 16 tipos COM no layout novo |
| **2** | Primeiro quadro: `ID3D12Device`, janela, swapchain, `ClearRTV` |
| **3** | Recursos nativos na VRAM, 3 remendos, **primeira imagem real** ("SELETOR DE CONTA") |

O que falta para as próximas está em [Pendências](/nativo/a-mapear).
