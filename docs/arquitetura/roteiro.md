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
