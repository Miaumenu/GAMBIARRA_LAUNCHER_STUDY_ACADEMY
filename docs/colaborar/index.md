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
| Escolher em que ajudar | [Pautas](/pautas) |
| Testar na sua máquina do jeito que todos testam | [Protocolo de testes](/colaborar/protocolo) |
| Entender os detalhes técnicos | [Estudos](/estudos/visao-geral) |

## Passo a passo

1. **Peça para entrar.** O dono adiciona seu login do GitHub em Settings → Collaborators. Seu login entra sozinho na lista de colaboradores.
2. **Crie sua pasta** dentro da plataforma e da placa em que você testa: `colaboradores/<plataforma>/<placa>/<seu-login>/`. Exemplo: `colaboradores/nvidia/rtx-4060-ti/juliemantrov/`. A placa vai em minúsculas, com hífen (`rx-550`, `rtx-3060-ti`, `arc-a770`, `m2-pro`); se a pasta da placa já existir, crie só a sua dentro dela.
3. **Teste seguindo o [protocolo](/colaborar/protocolo)**: mesma cena, mesmas medidas, uma mudança por vez.
4. **Registre cada teste** num arquivo `.md` com data, hora e nome curto, a partir do [modelo](/colaborar/arquivos).
5. **Abra um PR.** Se ele mexe só nas suas pastas, é aprovado e juntado sozinho. Mexer em qualquer outra coisa (relatório, pasta de outra pessoa, workflows) passa por revisão.

## Regras

1. **Diga no começo de cada relatório qual fork foi usado** (GambiarraLauncher, AconteseNvidia, VIctory-NVIDIA…), com versão ou commit.
2. Uma mudança por teste, na mesma cena, com base e teste no mesmo binário.
3. Todo número leva unidade e nível de evidência: Medido, Inferido ou Suposição.
4. Logs só sanitizados: sem nome de usuário do Windows, caminhos pessoais ou chaves.
5. Nada de arquivos do jogo, dumps, executáveis ou material de console sob contrato.
6. Resultado negativo também se registra: ele vai para [Não funciona](/funciona/nao-funciona).
7. Para uma receita virar ✅ confirmada, ela precisa ser reproduzida por 2 pessoas em hardware diferente.
8. **Só conta o que foi enviado por PR.** Relatório que ficou no seu PC, num chat ou num print não aparece na pasta nem no site. Envie quantos `.md` quiser, cada um no formato `colaboradores/<plataforma>/<placa>/<login>/AAAA-MM-DD_HHMM_nome-curto.md` (ex.: `colaboradores/nvidia/rtx-3070-ti/nexblood/AAAA-MM-DD_HHMM_nome-curto.md`). O título do PR não conta, só os arquivos dele.
9. **Pasta só com `README.md` = nada enviado ainda.** E o nome que aparece no topo da pasta é o do último commit (pode ser de quem revisou); a autoria do relatório fica no campo `autor` e no histórico do PR.
10. Qualquer tema é aceito, mesmo fora das [pautas](/pautas). Tema novo entra como ❄️ Frio.

## O que já entrou no site

Cada contribuição verificada e levada para o site é registrada em [`colaboradores/incorporados.md`](https://github.com/Miaumenu/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/blob/main/colaboradores/incorporados.md), para ninguém revisar ou publicar a mesma coisa duas vezes.
