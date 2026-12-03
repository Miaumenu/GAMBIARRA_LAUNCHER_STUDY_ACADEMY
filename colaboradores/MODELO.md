---
data: 2026-11-29
hora: "18:30"
nome: nome-curto-do-assunto
autor: seu-login-do-github
tipo: teste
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

tipo (escolha um; muda quais seções importam):
  teste            -> mediu fps numa configuração (foco em Dados e Solução)
  diagnostico      -> achou a causa de um problema (foco em Hipóteses e Análise)
  solucao          -> virou uma receita que outros repetem (foco em Solução)
  engenharia-reversa -> endereços, hashes, layouts (foco em Método e Dados)
  levantamento     -> sem execução, só levantamento (foco em Contexto e Análise)

estado: estudo | funcionou-1-maquina | confirmado | nao-funciona
fps_real: quadros reais por segundo no jogo (mediana), sem frame gen; "-" se não chegou ao jogo
fps_exibido: fps mostrado com frame gen (opcional)
receita: R-001...R-006 quando o teste reproduz uma receita (opcional)

Regras: https://miaumenu.github.io/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/colaborar/regras
Protocolo: https://miaumenu.github.io/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/colaborar/protocolo

A ideia deste padrão é mostrar COMO você chegou à solução, não só o resultado.
Preencha as seções na ordem; se uma não se aplica ao seu tipo, escreva "não se aplica".
-->

# Título curto do teste

**Fork usado:** nome do fork e versão ou commit. Se usou mais de um, diga todos e qual resultado é de qual.

## Resumo

Três linhas no máximo: qual era o problema, o que você fez e qual foi o resultado. Quem ler só isto já entende.

## Contexto

- **Máquina e ambiente:** o que não está no cabeçalho (driver, plano de energia, o que estava aberto).
- **O que já se sabia:** o estudo, a receita ou o problema de onde você partiu, com o link.
- **O que você queria descobrir:** a pergunta em uma frase.

## Hipóteses

O que você achou que era, antes de testar, e **como você poderia provar que estava errado**. Uma linha por hipótese.

- H1: …
- H2: …

## Método

O passo a passo **na ordem em que você fez**, com os comandos exatos, a cena usada e por quanto tempo. Alguém deve conseguir repetir só com isto.

```
GAMBIARRA_EXEMPLO=1
```

### Linha do tempo de tentativas (opcional)

Mostra o raciocínio e evita que outros repitam um caminho sem saída.

| # | O que tentei | Resultado | Por que mudei de rumo |
|---|---|---|---|
| 1 | | | |
| 2 | | | |

## Dados

A medição crua, antes e depois. Anexe o que prova (log sanitizado, CSV, captura de tela), com o mesmo prefixo do arquivo.

| Medida | Antes | Depois |
|---|---|---|
| Quadro mediano (ms) | | |
| p90 (ms) | | |
| RAM do processo (GB) | | |

**Nível de evidência:** Medido, Inferido ou Suposição (um por linha, se variar).

## Análise

- **O que os dados mostram:** a conclusão, ligada aos números acima.
- **O que tentei e não funcionou, e por quê:** tão útil quanto o que funcionou.
- **Limites deste teste:** o que não dá para concluir daqui.

## Solução

Só para `tipo: solucao` ou `teste` com resultado. O que aplicar, com o valor exato; como reproduzir; como desfazer.

```
GAMBIARRA_EXEMPLO=1
```

## Como conferir

A linha do log ou a captura que prova o resultado (logs sanitizados, sem caminhos pessoais).

## Como isto ajuda outros

- **Quem ganha:** placas ou plataformas que podem usar isto.
- **O que dá para repetir:** o passo que outra pessoa pode copiar, ou "nada, ainda é diagnóstico".
- **O que muda no projeto:** a receita, o estudo ou o problema afetado.

## Próximos passos

O que ficou em aberto e o que você (ou outro) faria a seguir.
