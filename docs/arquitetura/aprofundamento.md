---
title: "Aprofundamento"
description: "Três estudos para ir além: mapear APIs por fontes públicas, memória unificada e aliasing, e achar deltas de VTable automaticamente."
---

# Aprofundamento

Três estudos que os documentos de origem propunham como "tópicos de aprofundamento", reescritos com o que o projeto já sabe. Cada um termina com uma tarefa que alguém pode pegar.

## 1. Mapear APIs só com fontes públicas

**Pergunta.** Como montar a tabela "função do console → equivalente no PC" sem usar nenhum material sob contrato?

**Método.**

1. **Headers públicos do Xbox-GDK** (MIT, no GitHub da Microsoft): `XUser.h`, `XGameRuntime*.h`, `GameInput.h`, `XAsync.h`, `XTaskQueue.h`. Eles dão nomes, tipos, tamanhos de struct e códigos de erro. Foi assim que se descobriu que `XUserLocalId` tem 8 bytes, não 32.
2. **`dumpbin /exports` e `/imports`** no executável e nas DLLs do título: quem importa o quê. O executável tem 587 imports e exporta um único símbolo (`__XMemAllocationHooks__`); `xgameruntime.dll` não aparece, porque é carregada por `LoadLibraryExA` ([Identidade e imports](/nativo/arquitetura/identidade)).
3. **Ghidra:** achar o *stub* do runtime e cada chamada a `QueryApiImpl`, anotando o par (GUID do provedor, GUID da interface) e o slot do método chamado.
4. **Observação em runtime:** com o GambiarraLauncher em modo diagnóstico, cada área não implementada aparece no log uma vez (`runtime API area not implemented`, com os dois GUIDs). Essa é a lista viva do que falta.

**Tarefa.** Transformar o log de áreas não implementadas numa tabela em [A mapear](/nativo/a-mapear): GUIDs, header público correspondente, quantas vezes é chamado, se trava.

## 2. Memória unificada, ReBAR e aliasing

**Pergunta.** Como dar ao jogo "um endereço que vale para CPU e GPU" num PC com RAM e VRAM separadas, e o que fazer com recursos que dividem a mesma memória?

**O console.** Xbox Series tem um só pool de GDDR6 para CPU e GPU (com duas faixas de banda no Series X). Não existe cópia: a GPU lê o que a CPU acabou de escrever, desde que a cerca diga que pode.

**Os três jeitos no PC, do melhor para o pior.**

| Jeito | Onde o dado fica | Quem tem | Custo |
|---|---|---|---|
| Heap `GPU_UPLOAD` | VRAM, visível à CPU pelo BAR inteiro | Placas com ReBAR/SAM ligado e driver com suporte | Escrita da CPU pela PCIe; leitura da GPU em velocidade de VRAM |
| Heap `UPLOAD` | RAM do sistema | Todas | GPU lê pela PCIe a cada acesso |
| `UPLOAD` + cópia para `DEFAULT` | VRAM, depois de copiar | Todas | Uma cópia por quadro e memória em dobro |

A RX 550 não tem ReBAR; por isso a [Fase 3 de memória](/estudos/memoria) está bloqueada nela e a área C fica em `UPLOAD`.

**Aliasing (Pool 4).** O jogo põe vários alvos de desenho na mesma memória física, usados em momentos diferentes do quadro. No D3D12 isso é um `ID3D12Heap` com vários `CreatePlacedResource` no mesmo offset, e um `D3D12_RESOURCE_BARRIER_TYPE_ALIASING` (ou, nas *enhanced barriers*, `D3D12_BARRIER_LAYOUT_UNDEFINED` com `D3D12_TEXTURE_BARRIER_FLAG_DISCARD`) na troca de dono. Sem a barreira, a GPU pode ler o conteúdo do recurso anterior como lixo.

**Tarefa.** Medir, por placa, quanto da área C cabe em `GPU_UPLOAD` e o ganho de quadro contra `UPLOAD` (RTX 3060 Ti com ReBAR ligado e desligado). Registrar pelo [protocolo de testes](/colaborar/protocolo).

## 3. Achar deltas de VTable automaticamente

**Pergunta.** Em vez de contar slots à mão, dá para o motor descobrir sozinho onde a vtable do console diverge da do PC?

**Por que RTTI não ajuda.** As interfaces COM do D3D12 não têm RTTI de C++ útil, e o D3D12.X é outra implementação. O que existe é a **ordem dos métodos nos headers**.

**Método proposto.**

1. **Do lado do PC:** gerar a lista de métodos de cada interface na ordem do header do Agility SDK (`d3d12.h`), herança incluída. Slot = posição × 8.
2. **Do lado do console:** no Ghidra, cada chamada virtual do jogo é `call [reg+disp]` sobre um objeto de tipo conhecido. Agrupar os `disp` por interface e anotar o que cada um faz (número de argumentos, tipos usados).
3. **Alinhar as duas listas** como se alinha texto (*diff*): os métodos com a mesma assinatura em sequência casam; um "buraco" no PC é um método só do console. Foi assim que apareceram os +2 de `0x70` e de `0x1d8`.
4. **Conferir em runtime:** cada slot só do console começa como uma função que registra o slot e devolve `E_NOTIMPL`. O primeiro log diz quais o jogo realmente chama.

**Tarefa.** Um script (fora do motor) que lê `d3d12.h`, imprime a tabela slot → método e marca os pontos em que a tabela de [Superfície D3D12.X](/nativo/arquitetura/superficie) diverge. Sai uma conferência automática a cada nova versão do Agility SDK.

## Procedência

Só fontes públicas: headers do Xbox-GDK (MIT), Agility SDK, documentação da Microsoft, o nosso mapeamento e o código aberto do motor.
