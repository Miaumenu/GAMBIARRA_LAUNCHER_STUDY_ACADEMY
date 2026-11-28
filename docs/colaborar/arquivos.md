---
title: Arquivos e modelo
---

# Arquivos e modelo

## Nome do arquivo

Todo arquivo `.md` de contribuição (menos o `README.md` da sua pasta) tem **data, hora e um nome curto**:

```
AAAA-MM-DD_HHMM_nome-curto.md
```

Exemplo: `colaboradores/nvidia/juliemantrov/2026-11-28_1830_fsr3-frame-gen.md`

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
| `plataforma` | `amd`, `nvidia`, `intel` ou `mac` (igual à pasta) |
| `hardware` | GPU e VRAM, CPU, RAM, Windows, driver |
| `versao` | Commit do GambiarraLauncher usado |
| `estado` | `estudo`, `funcionou-1-maquina`, `confirmado` ou `nao-funciona` |
| `pauta` | ID da [pauta](/pautas) (`Q1`, `M3`…) ou `nova` |

## Modelo para copiar

<<< ../../colaboradores/MODELO.md{md}

O mesmo arquivo está em [`colaboradores/MODELO.md`](https://github.com/Miaumenu/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/blob/main/colaboradores/MODELO.md).
