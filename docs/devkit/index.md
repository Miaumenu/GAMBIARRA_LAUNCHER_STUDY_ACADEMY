---
title: Devkit — Xbox GDK
---

# Devkit: Xbox GDK

O título foi feito com o **Microsoft Game Development Kit (GDK)**, o kit de desenvolvimento do Xbox. Para rodá-lo no PC, o GambiarraLauncher precisa responder às chamadas que o jogo faz ao GDK do console. Esta área junta tudo o que já sabemos sobre isso e o estudo de como cada fabricante de placa (AMD, NVIDIA e Intel) lida com essas partes.

::: info Só a parte pública
O GDK tem uma parte pública (documentação, GDK para PC, samples abertos e headers publicados) e uma parte de console distribuída sob contrato (GXDK, com os headers do D3D12.X). **Este estudo usa só a parte pública e o que observamos o título fazer em execução.** Nada da parte sob contrato entra no projeto, nem copiado nem parafraseado. Ver [Procedência](#procedencia).
:::

## Estudos por fabricante

<div class="cartoes">
  <a class="cartao" href="./amd"><span class="id">AMD</span><h3>Radeon e o parentesco com o console</h3><p>A GPU do console é RDNA 2. RX 550 medida, caminho do FSR e escalarização.</p><span class="estado">Medido (RX 550)</span></a>
  <a class="cartao" href="./nvidia"><span class="id">NVIDIA</span><h3>GeForce RTX e o motor de referência</h3><p>Ondas de 32, DLSS e frame gen, RTX 3060 Ti, 4060 Ti e 3070 Ti.</p><span class="estado">Medido (motor de referência)</span></a>
  <a class="cartao" href="./intel"><span class="id">Intel</span><h3>Arc, integradas e a CPU Intel</h3><p>Ainda sem medição de GPU. O que esperar e o que testar primeiro.</p><span class="estado">A testar</span></a>
</div>

## O que o título usa do GDK

| Parte do GDK | Para que o título usa | Como o GambiarraLauncher trata hoje | Onde ver |
|---|---|---|---|
| **XMem** (`XMemAlloc`, `XMemVirtualAlloc`) | Alocar memória dizendo como CPU e GPU vão acessá-la | Registra os bits de proteção (`xmem.rs`); a memória vira janelas espelhadas no PC | [Memória](/estudos/memoria) |
| **D3D12.X** | A versão de console do Direct3D 12, com pacotes de comando gravados em linha | Traduzido para o D3D12 do PC (`gambiarra-gpu`); dois métodos de criação de pipeline (`0x1c8`, `0x218`) ainda sem implementação | [Cache, FSR e telas de abertura](/estudos/cache-fsr-abertura) |
| **Shaders do console** | Programas já compilados para a GPU RDNA 2 | Traduzidos para DXIL; mesh shaders emulados em placas sem suporte | [Compatibilidade](/estudos/compatibilidade) |
| **XboxBvhBuilder** | Montar a estrutura de ray tracing do próprio título | DLL real do pacote, com os estágios de GPU desligados | [R-002](/funciona/r-002-dlls-reais) |
| **FidelityFX para Xbox** (`amd_fidelityfx_loader_xbox.dll`) | Upscaling FSR | Loader real roda; o upscaler de console é recusado; proposta de encaminhar para o loader de PC | [4.10](/estudos/cache-fsr-abertura) |
| **Bink** (`Bink2Scarlett.dll`) | Vídeos | DLL real do pacote | [R-002](/funciona/r-002-dlls-reais) |
| **GameInput** | Controle | Teclado convertido em gamepad virtual (`gameinput.rs`) | [4.11](/estudos/cache-fsr-abertura) |
| **libHttpClient.GDK** | Rede | Stub, para manter o jogo offline | [Compatibilidade](/estudos/compatibilidade) |
| **DirectStorage** | Carregar dados do disco | No motor de referência, o staging foi reduzido de 256 para 64 MB | [11.7](/estudos/melhorias-motor) |

## Como estudamos o devkit sem a parte sob contrato

1. **Observar o título em execução.** O que ele pede, com que parâmetros e o que faz com a resposta (por exemplo, a classificação de memória pela proteção declarada, em [4.6](/estudos/memoria)).
2. **Usar a parte pública do GDK** para entender o contrato das funções (por exemplo, o `ffx_api_xbox.h` e o sample `AMD_FSR`, públicos no Xbox-GDK-Samples).
3. **Usar a documentação pública do D3D12 do PC** para decidir como traduzir (por exemplo, `OpenExistingHeapFromFileMapping` para a memória duplicada).

O levantamento completo, problema por problema, está em [Fontes públicas por problema](./fontes-publicas).

## Procedência {#procedencia}

Os headers do GXDK (por exemplo `d3d12_x.h`) trazem *Copyright (C) Microsoft Corporation. All Rights Reserved.* e são material de console distribuído sob contrato. Regra adotada: **nenhum material de console sob contrato entra no projeto**; todo código vem da fonte pública original, conferida pela URL.

A pesquisa em fontes públicas clonou sem checkout (só a árvore e os arquivos consultados) os repositórios `microsoft/Xbox-GDK-Samples` (commit de 06/11/2026), `GPUOpen-LibrariesAndSDKs/FidelityFX-SDK` (AMD FSR SDK 2.4.0, 28/10/2026), `microsoft/DirectX-Headers` (09/11/2026), `microsoft/DirectXTK12`, `microsoft/DirectStorage` e `microsoft/PixEvents`. As licenças foram lidas do arquivo LICENSE de cada um. Nada foi compilado ou executado.

## Para colaborar nesta área

Relatórios sobre o devkit seguem as mesmas [regras](/colaborar/) e vão na pasta da sua placa. Use `pauta: nova` se o tema ainda não estiver nas [pautas](/pautas), e diga no começo qual fork foi usado.
