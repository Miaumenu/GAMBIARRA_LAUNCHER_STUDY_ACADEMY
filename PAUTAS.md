# Pautas

As pautas são **todos os temas que já existem no relatório** (hipóteses, pontos de ataque e propostas). Nada aqui é fechado: **qualquer contribuição é aceita**, mesmo sobre um tema que ainda não está na lista. Um tema novo entra como ❄️ Frio e sobe de temperatura conforme alguém trabalha nele.

A temperatura diz onde concentrar esforço agora, rumo à meta de **30 fps reais**:

| Nível | Quer dizer |
|---|---|
| 🔥 **Quente** | Causa achada ou próximo passo claro, e grande impacto. Prioridade agora. |
| 🌡️ **Morno** | Caminho conhecido, depende de algo quente ou de portar código. |
| ❄️ **Frio** | Em aberto, precisa de estudo ou de hardware específico. |
| 🧊 **Gelado** | Parado ou descartado. Fica registrado para ninguém repetir sem motivo novo. |

A coluna "No site" aponta a seção do relatório em https://miaumenu.github.io/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/

## 🔥 Quente

| ID | Pauta | No site | Próximo passo |
|---|---|---|---|
| Q1 | Cena preta: o fator de lux sai 0 porque a entrada do `ComputeLuxCompressionInfo` está ligada como buffer cru (H15, H16) | 4.14 | Ligar a view como textura e ver `lux > 0` sem `GAMBIARRA_FORCE_LUX` |
| Q2 | Cache de pipelines grava 0 MB e derruba o dispositivo (H13) | 4.12 | Ler o arquivo para buffer próprio e trocar o arquivo só no próximo início |
| Q3 | Memória duplicada: abrir a seção do jogo como heap com `OpenExistingHeapFromFileMapping` (H14) | 4.6, 12.2 | Interruptor novo só para janelas sem escrita da GPU; medir RAM e cópias |
| Q4 | Falso alarme de escrita da GPU faz a CPU esperar (H17) | 11.6 | Procurar no nosso código o equivalente de `late_blocked` e medir a espera por motivo |
| Q5 | Passar das telas de abertura (H12) | 4.11 | Confirmar a sequência de teclas corrigida numa corrida |

## 🌡️ Morno

| ID | Pauta | No site | Próximo passo |
|---|---|---|---|
| M1 | FSR: encaminhar o loader do título para o loader DX12 com FSR 3 | 4.10 | Expor as funções do loader no HLE e forçar o provedor FSR 3 |
| M2 | Não devolver à CPU o que ela não lê (Fase 2, `GAMBIARRA_WC_KEEPS` com tamanho mínimo) | 8.1 (C2) | Implementar atrás de interruptor |
| M3 | Portar as variáveis de memória que funcionaram no motor de referência (janela de 1 MiB, pedaço final, snapshots, staging) (H6) | 11.7 | Conferir se existem no nosso código; portar as que faltarem |
| M4 | RAM do processo: devolver páginas liberadas, tirar a cópia em RAM das cópias na placa, pressão de memória para 16 GB (K2–K4) | 11.6 | Mapear para os nossos `xmem.rs` e `shadow.rs` |
| M5 | Abrir espaço na VRAM: alvos fixos, `TEXTURE_MAX`, barreira no lugar de cópia de aliasing | 8.1 (C3), 7 (M4) | Inventário dos alvos de tamanho fixo |
| M6 | Portar `merge.rs`, thread de envio e `bink.rs` | 5.3, 8.1 (G) | Começar por `merge.rs` |
| M7 | Slots nulos restantes depois da cura da cena preta (H11) | 4.9 | Contar de novo depois do Q1; usar `port_descriptors.rs` |

## ❄️ Frio

| ID | Pauta | No site | Próximo passo |
|---|---|---|---|
| F1 | Frame generation (FSR 3 FG; DLSS FG só em RTX 40+) | 5.3 | Só depois de 20–25 fps reais |
| F2 | Medir o quadro com PIX e sobrepor CPU e GPU (N1) | 12.3 | Captura de timing na cena de abertura |
| F3 | Heap de descritores maior que 1.000.000 (N5) | 7 (M10) | Consultar o tier e o limite real do driver |
| F4 | Programas wave64 em placa só-wave32 (N4) | 12.2 | Rebaixar intrínsecos de onda no tradutor |
| F5 | Slots `0x218`/`0x1c8` e pipeline a partir de blob (H4) | 4.10 | Logar os blocos e o chamador |
| F6 | Significado do bit `0x20000` da memória (H7) | 4.6 | Medir quem escreve e quem lê |
| F7 | Driver novo na RX 550 (H8) | 6.2 | Atualizar e repetir a medição |
| F8 | Custo das instruções emuladas em CPUs Intel (H9) | 4.13 | Emulações por segundo |
| F9 | Platô ou vazamento de memória (H5) | 6.2 | Corrida de 10 minutos ou mais |
| F10 | Ferramenta de benchmark padrão e placar por hardware | — | Definir o CSV comum |

## 🧊 Gelado

| ID | Pauta | No site | Motivo |
|---|---|---|---|
| G1 | Juntar grupos wave32 numa onda de 64 na RX 550 | 4.8 | Piorou 2–3× |
| G2 | Janelas na VRAM sem Resizable BAR | 4.7 | Bloqueado pelo hardware; Q3 é o outro caminho |
| G3 | Cortar efeitos ou baixar abaixo de 720p | 4.4 | O custo não está nos shaders nem nos pixels |
| G4 | `VICTORY_CARD_COMPARE_EVERY` (P14) | 11.6 | Ligado ao crash dos ~25 min |
| G5 | Ray tracing próprio do título (BVH) | 4.13, 7 (M7) | Só faz sentido em placa capaz, depois do resto |
| G6 | Exportar o mapa para outro motor | 4.13 | Não há extrator; política de assets proíbe |

## Como usar

- No cabeçalho da sua contribuição, acrescente `pauta: Q1` (ou o ID que for). Se for tema novo, escreva `pauta: nova` e descreva no texto.
- A temperatura muda por PR neste arquivo, revisado pelo dono.
- Quando uma pauta quente for resolvida, ela sai daqui e vira receita do que funciona.
