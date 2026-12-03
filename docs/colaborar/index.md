---
title: Como participar
---

# Como participar

Este é um repositório aberto, de muitas pessoas com o mesmo objetivo: **rodar o título com o GambiarraLauncher a 30 fps reais em todo hardware que conseguirmos**. Cada um testa no PC que tem e registra o que viu. O que der certo vira [receita](/funciona/); o resto continua nos [estudos](/estudos/visao-geral).

## Onde ver o quê

| Se você quer… | Vá para |
|---|---|
| Saber o que já funciona e repetir no seu PC | [O que funciona](/funciona/) |
| Saber o que já foi testado e não funciona | [Não funciona](/funciona/nao-funciona) |
| Escolher em que ajudar | [Pedidos de teste](/pedidos) |
| Ver tudo o que foi testado na sua placa | [Placas](/placas/) |
| Testar na sua máquina do jeito que todos testam | [Protocolo de testes](/colaborar/protocolo) |
| Entender os detalhes técnicos | [Estudos](/estudos/visao-geral) |

## Passo a passo

1. **Peça para entrar.** Peça ao dono do projeto para adicionar seu login do GitHub como colaborador. Seu login entra sozinho na lista de colaboradores.
2. **Crie sua pasta** dentro da plataforma e da placa em que você testa: `colaboradores/<plataforma>/<placa>/<seu-login>/`. Exemplo: `colaboradores/nvidia/rtx-4060-ti/juliemantrov/`. A placa vai em minúsculas, com hífen (`rx-550`, `rtx-3060-ti`, `arc-a770`, `m2-pro`); se a pasta da placa já existir, crie só a sua dentro dela.
3. **Teste seguindo o [protocolo](/colaborar/protocolo)**: mesma cena e mesmas medidas.
4. **Registre cada teste** num arquivo `.md` com data, hora e nome curto, a partir do [modelo](/colaborar/arquivos), seguindo as [regras](/colaborar/regras).
5. **Abra um PR.** Se ele mexe só nas suas pastas, é aprovado e juntado sozinho. Mexer em qualquer outra coisa (relatório, pasta de outra pessoa, workflows) passa por revisão.

## Regras

Todas as regras ficam numa página só: **[Regras](/colaborar/regras)**. As obrigatórias, em resumo:

| Nº | Regra |
|---|---|
| R1 | Pasta `colaboradores/<plataforma>/<placa>/<login>/` |
| R2 | Arquivo `AAAA-MM-DD_HHMM_nome-curto.md`, quantos quiser |
| R3 | Cabeçalho completo |
| R4 | Fork no começo |
| R5 | Só conta o que foi enviado por PR |
| R6 | Todas as mudanças listadas, com valores exatos |
| R7 | Seção "Como isto ajuda outros" |
| R8 | Número com unidade e nível de evidência |
| R9 | Logs sanitizados |
| R10 | Nada do jogo nem de console sob contrato |
| R11 | Só a sua pasta |

## O que já entrou no site

Cada contribuição verificada e levada para o site é registrada em [`colaboradores/incorporados.md`](https://github.com/Miaumenu/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/blob/main/colaboradores/incorporados.md), para ninguém revisar ou publicar a mesma coisa duas vezes.
