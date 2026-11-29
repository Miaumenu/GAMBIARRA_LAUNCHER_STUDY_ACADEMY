---
data: 2026-11-28
hora: "18:30"
nome: nome-curto-do-assunto
autor: seu-login-do-github
plataforma: nvidia
hardware: GPU e VRAM, CPU, RAM, Windows, driver
fork: nome do fork e versão ou commit (ex.: GambiarraLauncher, commit 3d65ba2)
versao: commit ou release usado
estado: estudo
fps_real: -
fps_exibido: -
receita: -
---

<!--
Copie este arquivo para colaboradores/<plataforma>/<placa>/<login>/AAAA-MM-DD_HHMM_nome-curto.md
(placa em minúsculas com hífen, ex.: colaboradores/nvidia/rtx-4060-ti/seu-login/)
e troque os valores do cabeçalho. Apague este comentário.
estado: estudo | funcionou-1-maquina | confirmado | nao-funciona
Regras: https://miaumenu.github.io/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/colaborar/regras
Siga o protocolo de testes: https://miaumenu.github.io/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/colaborar/protocolo
fps_real: quadros reais por segundo no jogo (mediana), sem frame gen; "-" se não chegou ao jogo
fps_exibido: fps mostrado com frame gen (opcional)
receita: R-001...R-006 quando o teste reproduz uma receita (opcional)
-->

# Título curto do teste

**Fork usado:** nome do fork e versão ou commit. Se usou mais de um, diga todos e qual resultado é de qual.

## O que eu quis testar

Uma ou duas frases.

## O que mudei

Pode mudar quantas coisas quiser; liste todas, com valores exatos:

```
GAMBIARRA_EXEMPLO=1
```

## Como reproduzir

1. Passo a passo, com os comandos exatos.
2. Cena usada e por quanto tempo.

## Resultado

| Medida | Antes | Depois |
|---|---|---|
| Quadro mediano (ms) | | |
| p90 (ms) | | |
| RAM do processo (GB) | | |

Nível de evidência: Medido, Inferido ou Suposição.

## Como conferir

A linha do log ou a captura que prova o resultado (logs sanitizados, sem caminhos pessoais).

## Como desfazer

O que voltar ao normal.

## Como isto ajuda outros

- **Quem ganha:** placas ou plataformas que podem usar isto.
- **O que dá para repetir:** o passo que outra pessoa pode copiar, ou "nada, ainda é diagnóstico".
- **O que muda no projeto:** a receita, o estudo ou o problema afetado.
