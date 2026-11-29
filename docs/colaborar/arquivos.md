---
title: Arquivos e modelo
---

# Arquivos e modelo

## Nome do arquivo

Envie quantos quiser. Todo arquivo `.md` de contribuição (menos o `README.md` da sua pasta) tem **data, hora e um nome curto**:

```
AAAA-MM-DD_HHMM_nome-curto.md
```

Exemplo: `colaboradores/nvidia/rtx-4060-ti/juliemantrov/2026-11-28_1830_fsr3-frame-gen.md`

- **Data e hora:** do teste, no horário de Brasília, em 24 h.
- **Nome curto:** de 3 a 40 caracteres, minúsculas sem acento, números e hífen.
- **Imagens, logs e CSVs:** qualquer nome, de preferência com o mesmo prefixo do `.md`.

Um PR com `.md` fora desse padrão não entra sozinho: fica para revisão até o nome ser corrigido.

## Cabeçalho obrigatório

| Campo | O que pôr |
|---|---|
| `data`, `hora` | Quando o teste foi feito |
| `nome` | O mesmo nome curto do arquivo |
| `autor` | Seu login do GitHub |
| `tipo` | Opcional: `teste`, `diagnostico`, `solucao`, `engenharia-reversa` ou `levantamento` (muda quais seções do relatório importam) |
| `plataforma` | `amd`, `nvidia`, `intel` ou `mac` (igual à pasta) |
| `hardware` | GPU e VRAM, CPU, RAM, Windows, driver |
| `fork` | **Qual fork (motor) foi usado**, com versão ou commit: `GambiarraLauncher, commit 3d65ba2`, `AconteseNvidia 0.2.4 (engine-v2)`… |
| `versao` | Commit ou release usado |
| `estado` | `estudo`, `funcionou-1-maquina`, `confirmado` ou `nao-funciona` |
| `fps_real` | Quadros reais por segundo no jogo (mediana), sem frame gen. `-` se não chegou ao jogo |
| `fps_exibido` | Opcional: fps mostrado com frame gen |
| `receita` | Opcional: `R-00X` quando o teste reproduz uma [receita](/funciona/) |

## As seções do relatório: mostre como chegou

O [modelo](#modelo-para-copiar) traz seções fixas, na ordem, para o relatório mostrar **como você chegou à solução**, não só o resultado:

| Seção | O que responde |
|---|---|
| **Resumo** | Três linhas: problema, o que fez, resultado |
| **Contexto** | Ambiente, de onde partiu e a pergunta |
| **Hipóteses** | O que achou que era e como provaria o contrário |
| **Método** | Passo a passo na ordem feita, com comandos; tabela "linha do tempo de tentativas" (opcional) |
| **Dados** | Antes e depois, com anexos (log, CSV, captura) |
| **Análise** | O que os dados mostram, **o que tentou e não funcionou**, e os limites |
| **Solução** | O que aplicar, como reproduzir, como desfazer |
| **Como isto ajuda outros** | Quem ganha, o que dá para repetir, o que muda no projeto |
| **Próximos passos** | O que ficou em aberto |

Registrar o que **não** funcionou é tão útil quanto o que funcionou: evita que outra pessoa repita o mesmo caminho.

## Fork no começo do relatório

Todo relatório diz qual fork foi usado **logo no começo**: no campo `fork` do cabeçalho e na primeira linha do texto, abaixo do título (`**Fork usado:** …`). Números de forks diferentes não se comparam. Se o teste usou mais de um fork, diga todos e qual resultado é de qual.

## Como isto ajuda outros

Obrigatório em todo relatório ([R7](/colaborar/regras#r7-como-isto-ajuda-outros)): a última seção diz quem ganha com o teste, o que os outros podem repetir e o que muda no projeto.

## Onde salvar

```
colaboradores/<plataforma>/<placa>/<seu-login>/AAAA-MM-DD_HHMM_nome-curto.md
```

A placa vai em minúsculas, com hífen (`rtx-4060-ti`, `rx-550`, `arc-a770`, `m2-pro`). Se a pasta da placa já existir, crie só a sua pasta dentro dela.

## Modelo para copiar

<<< ../../colaboradores/MODELO.md{md}

O mesmo arquivo está em [`colaboradores/MODELO.md`](https://github.com/Miaumenu/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/blob/main/colaboradores/MODELO.md).
