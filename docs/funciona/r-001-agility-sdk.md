---
title: R-001 Agility SDK
---

# R-001 · Agility SDK habilita Shader Model 6.6 no Windows 10

**Estado:** 🔁 Funcionou em 1 máquina · **Detalhes no estudo:** [Compatibilidade](/estudos/compatibilidade)

## O que resolve

O GambiarraLauncher exige shaders DXIL em Shader Model 6.6. O runtime D3D12 que vem com o Windows 10 parava no 6.5: as root signatures com flags de indexação direta (`0xc00`) eram recusadas com `E_INVALIDARG` e nada era desenhado (`drawn=0`).

## Testado em

| Item | Valor |
|---|---|
| GPU | Radeon RX 550, 2 GB (Polaris / GCN 4) |
| Driver | AMD 31.0.12029.10015 |
| Sistema | Windows 10 19045 |
| CPU / RAM | Ryzen 7 3700X / ~24 GB |
| Versão | build `diag` de 28/11/2026 |

## Passo a passo

1. Compile o build de diagnóstico:
   ```powershell
   cargo build --locked --profile diag -p gambiarra-cli --features diagnostics
   ```
2. Coloque o `D3D12Core.dll` do Agility SDK 618 em `target\diag\D3D12\`. O módulo `agility.rs` carrega o runtime dessa pasta.
3. Rode o título normalmente.

## Resultado esperado

- A consulta de Shader Model 6.6 passa a responder suportado.
- As root signatures com flags `0xc00` deixam de ser recusadas.

## Como conferir

No log, a consulta de SM 6.6 aparece uma vez, com o resultado. Antes: `supported=false`. Depois: suportado, e sem `Unsupported bit-flag set (root signature flags c00)`.

## Como desfazer

Remova a pasta `target\diag\D3D12\`.

## Reproduções

| Quem | Hardware | Resultado |
|---|---|---|
| (relatório) | Radeon RX 550 | ✅ |
