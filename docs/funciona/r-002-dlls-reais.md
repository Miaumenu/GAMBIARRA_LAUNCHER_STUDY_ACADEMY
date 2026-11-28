---
title: R-002 DLLs reais
---

# R-002 · DLLs reais do pacote no lugar dos stubs

**Estado:** 🔁 Funcionou em 1 máquina · **Detalhes no estudo:** [Compatibilidade](/estudos/compatibilidade)

## O que resolve

Quatro crashes tinham a mesma família de causa: stubs de DLLs do título que respondiam "OK" sem preencher a resposta. Com o pacote completo no lugar certo, as DLLs reais funcionam melhor que qualquer stub.

| # | Sintoma | Correção |
|---|---|---|
| 1 | INT3 em `+0x2237178` no System Init | `game_dir` apontando para o pacote completo (o título checa a raiz de `G:/`) |
| 2 | INT3 em `+0x56ABFA5` | DLL real do `XboxBvhBuilder`, com os estágios de GPU desligados |
| 3 | Tela inicial preta | `Bink2Scarlett.dll` real |
| 4 | Divisão por zero em `+0x28F03E8` | Loader real do FidelityFX (ver também [4.10](/estudos/cache-fsr-abertura)) |

## Testado em

Radeon RX 550, Windows 10 19045, build `diag` de 28/11/2026.

## Passo a passo

1. Em `gambiarra-cli.toml`, aponte `game_dir` para a pasta do pacote completo do título, não para uma pasta só com o executável.
2. Desligue os estágios de GPU do construtor de BVH:
   ```powershell
   $env:GAMBIARRA_BVH_BUILDER = '0'
   ```
3. Rode o título. Só o `libHttpClient.GDK.dll` continua em stub, para manter o jogo offline.

## Resultado esperado

O título passa do System Init, mostra os vídeos de abertura e chega à abertura em 3D.

## Como conferir

O log não mostra mais os INT3 nos endereços acima nem a divisão por zero; os vídeos de abertura aparecem.

## Como desfazer

Volte o `game_dir` anterior e tire `GAMBIARRA_BVH_BUILDER`.

## Reproduções

| Quem | Hardware | Resultado |
|---|---|---|
| (relatório) | Radeon RX 550 | ✅ |
