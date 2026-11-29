---
title: "Ferramentas, roteiro e riscos"
description: "As ferramentas, o roteiro por fases, os riscos com mitigação e as métricas de sucesso."
---

# Ferramentas, roteiro e riscos

## Ferramentas

| Para quê | Ferramentas |
|---|---|
| Desenvolvimento | Visual Studio 2022 (C++20), Windows SDK, DirectX 12 Agility SDK |
| Engenharia reversa | Ghidra, x64dbg, inspetor de memória em tempo real |
| Análise gráfica | RenderDoc (captura de quadros), PIX, ferramentas de depuração de GPU |
| Ganchos e injeção | MinHook ou Detours (inline hook), visualizador de exportações de DLL |
| Verificação | CFF Explorer (análise de PE), Process Monitor (chamadas de sistema) |

> Todas de uso público. As exportações do GDK são conferidas pelos **headers públicos do Xbox-GDK** (MIT); nenhum material de console sob contrato entra no projeto.

## Roteiro por fases

Cada fase tem um objetivo verificável. A regra é **incremental**: fazer iniciar, depois renderizar, só então otimizar.

| Fase | Objetivo | Pronto quando |
|---|---|---|
| 1 | Mapeamento e ambiente | Tabela de funções (API do Xbox → API do PC) e hash do executável conferido |
| 2 | Proxy DLL | O jogo carrega as DLLs-proxy sem travar e aceita a entrada |
| 3 | VTable | Os deltas (+4 e +2) corrigidos; o capturador mostra quadros sendo gerados |
| 4 | Memória | Bloco contíguo C+D+E alocado; o inspetor confirma os endereços |
| 5 | Integração | Todos os módulos juntos; 30+ minutos estável |
| 6 | Otimização | Menos custo do gancho; sincronização de memória mais rápida; documentação publicada |

## Riscos e mitigações

| Risco | Mitigação |
|---|---|
| **Atualização do jogo** muda endereços e hashes | Detectar a versão; manter tabela de offsets por versão; usar assinaturas de bytes em vez de endereço fixo |
| **Verificação de integridade** do jogo | Trabalhar só em memória, em tempo de execução; não alterar o executável no disco (como fazem os [três remendos](/nativo/arquitetura/remendos), que conferem o hash antes de tocar em qualquer byte) |
| **Custo da tradução** adiciona latência | Medir com o capturador de quadros; guardar em cache as traduções frequentes; thread dedicada para sincronizar |
| **Hardware diferente** sem todas as capacidades | Detectar as capacidades da GPU em runtime; ter caminho alternativo (ex.: FSR no lugar de recursos exclusivos) |

## Métricas de sucesso

**Funcionalidade:** o jogo inicia sem travar; os controles respondem; o render sai sem artefato; estável por mais de uma hora.

**Desempenho:** quadro próximo do alvo da faixa de hardware (ver [Hardware](/hardware)); pouca latência de entrada; memória e tempo de carregamento dentro de uma margem do nativo.

**Qualidade de código:** as funções críticas cobertas por teste; sem vazamento de memória; APIs públicas documentadas; compila sem aviso.

## Extensões futuras (offline)

Ideias para depois do básico funcionar, todas **locais e offline**:

- **Áudio espacial:** traduzir o caminho de áudio do console para o do Windows.
- **Saves e conquistas locais:** guardar progresso e conquistas no disco, sem serviço online.
- **Ferramenta de depuração:** uma tela em tempo real com o monitor de chamadas de API, o visualizador da VTable e o inspetor da memória unificada.

## Como isto se liga ao resto do projeto

- As descobertas que o desenho usa estão no [mapeamento Ghidra](/nativo/mapeado).
- A via alternativa, que troca as APIs em vez de traduzir, é a [Native](/nativo/).
- Quando um passo falhar, o sinal no log remete aos [problemas comuns](/problemas/).
- Para contribuir com medições, use o [protocolo de testes](/colaborar/protocolo) e o padrão de relatório em [Arquivos e modelo](/colaborar/arquivos).
