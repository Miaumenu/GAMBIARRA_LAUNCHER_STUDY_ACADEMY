---
title: "Ferramentas, roteiro e riscos"
description: "As ferramentas, o roteiro por fases, os riscos com mitigação e as métricas de sucesso."
---

# Ferramentas, roteiro e riscos

## Ferramentas

| Para quê | Ferramentas |
|---|---|
| Desenvolvimento | Visual Studio 2022 (C++20), Windows SDK, DirectX 12 Agility SDK |
| Engenharia reversa | Ghidra (ou IDA), x64dbg, inspetor de memória em tempo real |
| Análise gráfica | RenderDoc (captura de quadros), PIX on Windows, NVIDIA Nsight Graphics (ray tracing), Radeon GPU Profiler |
| Ganchos e injeção | MinHook ou Detours (inline hook), visualizador de exportações de DLL |
| Verificação | `dumpbin`, CFF Explorer (análise de PE), Dependencies (sucessor do Dependency Walker), Process Monitor (chamadas de sistema) |
| Medição | PresentMon (quadro e latência), Process Explorer e GPU-Z (memória), Gerenciador de Tarefas |

> Todas de uso público. As exportações do GDK são conferidas pelos **headers públicos do Xbox-GDK** (MIT); nenhum material de console sob contrato entra no projeto.

## Roteiro por fases

Cada fase tem um objetivo verificável. A regra é **incremental**: fazer iniciar, depois renderizar, só então otimizar.

| Fase | Objetivo | Pronto quando |
|---|---|---|
| 1 | Mapeamento e ambiente | Tabela de funções (API do Xbox → API do PC) e hash do executável conferido |
| 2 | Identidade | `QueryApiImpl` responde com o usuário local; o jogo passa da tela inicial |
| 2b | Entrada | Controle e teclado navegam os menus |
| 3 | VTable | Vtables na ordem do console (+2 no aparelho e na fila a partir de `0x70`, +2 na lista a partir de `0x1d8`); o capturador mostra quadros sendo gerados |
| 4 | Memória | Área C num bloco só (`GPU_UPLOAD` ou `UPLOAD`), sincronizada por cerca; o inspetor confirma os endereços |
| 5 | I/O | Streaming por DirectStorage (ou I/O assíncrono); sem picos de 500 ms+ |
| 6 | Integração | Todos os módulos juntos; 30+ minutos estável |
| 7 | Otimização | Menos custo do gancho; sincronização de memória mais rápida; documentação publicada |

## Checklist por fase

O critério de sucesso de cada fase é o que destrava a próxima. Marque só o que foi **medido** e registrado pelo [protocolo de testes](/colaborar/protocolo).

### Fase 1: preparação

- [ ] Ler os headers públicos do Xbox-GDK das áreas usadas (`XUser`, `XGameRuntime`, `GameInput`, `XAsync`, `XTaskQueue`)
- [ ] Rodar `dumpbin /imports` no executável e nas DLLs do título; guardar a lista (sem os binários)
- [ ] Conferir o SHA-256 do executável ([Verificação](/arquitetura/verificacao))
- [ ] Montar o ambiente (Visual Studio ou Rust, Windows SDK, Agility SDK)

### Fase 2: identidade

- [ ] `QueryApiImpl` atende o provedor de usuário; `XUserGetLocalId` grava **8 bytes**
- [ ] `XUserGetState` = conectado; `XUserGetIsGuest` = falso; token devolve `0x89245111`
- [ ] O log lista cada área não implementada uma vez
- [ ] Process Monitor mostra que nada procura uma `xgameruntime.dll` real no disco

**Sucesso:** o jogo passa da tela inicial sem travar.

### Fase 2b: entrada

- [ ] Máscaras de botão conferidas com o `GameInput.h` (Menu `0x1` … R3 `0x2000`)
- [ ] Gatilhos de 0 a 1 e analógicos de -1 a 1, com o Y para cima positivo
- [ ] Teclado só com a janela em foco; controle XInput tem prioridade
- [ ] Sem entrada "fantasma" nem repetida ao conectar e desconectar

**Sucesso:** navegar todos os menus com controle e com teclado.

### Fase 3: renderização

- [ ] Vtables do aparelho, da fila e da lista na ordem do console
- [ ] Métodos com `sret` e `RCX`/`RDX` trocados tratados um a um
- [ ] Cada slot só do console começa registrando a chamada e devolvendo `E_NOTIMPL`
- [ ] Debug layer do D3D12 ligado, sem erro de validação; captura de quadro mostra desenhos chegando

**Sucesso:** um quadro válido na tela, mesmo incompleto, a mais de 1 fps.

### Fase 4: memória

- [ ] Cada `XMemVirtualAlloc` classificado pelos bits de proteção ([Modelo de memória](/nativo/arquitetura/memoria))
- [ ] Área C num recurso só, mapeado uma vez; nunca lido de volta
- [ ] Reescrita da área C esperando a cerca do quadro N-2
- [ ] Pool 4 com `CreatePlacedResource` e barreira de aliasing na troca

**Sucesso:** carregar uma fase inteira sem *access violation* nem textura trocada.

### Fase 5: I/O

- [ ] Filas de DirectStorage do Windows; I/O assíncrono comum quando não houver
- [ ] Leitura antecipada dos *assets* da área seguinte

**Sucesso:** quadro abaixo de 33 ms (30 fps), sem picos de 500 ms+ nas transições.

### Fase 6: integração e validação final

- [ ] Uma hora seguida sem travar, passando por menus, jogo e carregamentos
- [ ] Pelo menos uma placa de cada fabricante (AMD, NVIDIA, Intel) e Windows 10 e 11
- [ ] Limitações e bugs conhecidos registrados em [Não funciona](/funciona/nao-funciona)

**Sucesso:** a mesma receita funciona em hardware de outra pessoa.

> **Ordem de trabalho:** fazer funcionar, depois fazer certo, só então fazer rápido. Não otimizar antes de ter o jogo iniciando, depois renderizando.

## Riscos e mitigações

| Risco | Mitigação |
|---|---|
| **Atualização do jogo** muda endereços e hashes | Detectar a versão; manter tabela de offsets por versão; usar assinaturas de bytes em vez de endereço fixo |
| **Verificação de integridade** do jogo | Trabalhar só em memória, em tempo de execução; não alterar o executável no disco (como fazem os [três remendos](/nativo/arquitetura/remendos), que conferem o hash antes de tocar em qualquer byte) |
| **Custo da tradução** adiciona latência | Medir com o capturador de quadros; guardar em cache as traduções frequentes; thread dedicada para sincronizar |
| **Hardware diferente** sem todas as capacidades | Detectar as capacidades da GPU em runtime; ter caminho alternativo (ex.: FSR no lugar de recursos exclusivos; [emulação de mesh](/funciona/r-003-emulacao-mesh) onde não há mesh shader; ray tracing desligado onde não há DXR) |
| **Documento de estudo errado** vira código | Conferir cada número contra o mapeamento e os headers públicos antes de implementar ([Correções](/arquitetura/correcoes)) |

## Métricas de sucesso

**Funcionalidade:** o jogo inicia sem travar; os controles respondem; o render sai sem artefato; estável por mais de uma hora.

**Desempenho:** quadro próximo do alvo da faixa de hardware (ver [Hardware](/hardware)); pouca latência de entrada; memória e tempo de carregamento dentro de uma margem do nativo.

**Qualidade de código:** as funções críticas cobertas por teste; sem vazamento de memória; APIs públicas documentadas; compila sem aviso.

### Alvo por métrica

Valores de referência, sempre relativos à [faixa de hardware](/hardware) (uma RX 550 não mira o mesmo que uma RTX 4060 Ti):

| Métrica | Alvo | Tolerância |
|---|---|---|
| Quadro mediano | O alvo da faixa (ver [Hardware](/hardware)) | — |
| Quadro no p99 | Perto do mediano, sem picos | +20% |
| Tempo de carregamento | Próximo do esperado | +20% |
| Latência de entrada | Baixa, imperceptível | < 40 ms |
| RAM e VRAM | Dentro do que a placa tem | +25% |

Medir com ferramentas públicas: capturador de quadros, PresentMon (latência) e os medidores de memória do Windows e da GPU.

## Extensões futuras (offline)

Ideias para depois do básico funcionar, todas **locais e offline**:

- **Áudio espacial:** traduzir o caminho de áudio do console para o do Windows.
- **Saves e conquistas locais:** guardar progresso e conquistas no disco, sem serviço online.
- **Ferramenta de depuração:** uma tela em tempo real com o monitor de chamadas de API, o visualizador da VTable e o inspetor da memória unificada.

## Procedência e aspectos legais

Este é um estudo de **interoperabilidade e compatibilidade**, no mesmo espírito de projetos como Wine e Proton. As regras do projeto:

- **Só fontes públicas:** headers públicos do Xbox-GDK (MIT), documentação da Microsoft e observação em runtime. Nenhum material de console sob contrato entra no repositório.
- **Zero bytes do jogo:** só endereços (RVA), hashes e descrições nossas. Nada do executável, dos shaders ou das texturas.
- **Offline, um jogador:** a rede fica desligada e o perfil é local. Nada de contornar serviço online, DRM ou proteção de multiplayer.
- **Não distribuir binários do jogo** nem binários modificados.

A engenharia reversa **para interoperabilidade** é reconhecida em algumas leis (nos EUA, a seção 1201(f) do DMCA; na UE, o artigo 6 da Diretiva 2009/24/EC), mas isso **não é aconselhamento jurídico**: cada um responde pelo uso que faz e pela licença do software que possui.

## Como isto se liga ao resto do projeto

- As descobertas que o desenho usa estão no [mapeamento Ghidra](/nativo/mapeado).
- A via alternativa, que troca as APIs em vez de traduzir, é a [Native](/nativo/).
- Quando um passo falhar, o sinal no log remete aos [problemas comuns](/problemas/).
- Para contribuir com medições, use o [protocolo de testes](/colaborar/protocolo) e o padrão de relatório em [Arquivos e modelo](/colaborar/arquivos).
