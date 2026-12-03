---
title: Regras
---

# Regras

Esta é a única lista de regras do projeto. As outras páginas apontam para cá pelo número (R1, R2…). Na revisão, um ajuste é pedido pelo número: "falta R7".

- **Obrigatória:** sem ela, o relatório não entra no site, e a verificação dos colaboradores avisa.
- **Recomendada:** boa prática, que não bloqueia nada.

## Obrigatórias

| Nº | Regra | Certo | Errado |
|---|---|---|---|
| **R1** | **Pasta** `colaboradores/<plataforma>/<placa>/<login>/`. Plataforma `amd`, `nvidia`, `intel` ou `mac`; placa em minúsculas com hífen; login do GitHub. | `nvidia/rtx-3070-ti/nexblood/` | `nvidia/nexblood/rtx3070ti/` |
| **R2** | **Nome do arquivo** `AAAA-MM-DD_HHMM_nome-curto.md`, com a data e a hora do teste (Brasília, 24 h). **Envie quantos `.md` quiser**, no mesmo PR ou em PRs separados. | `colaboradores/nvidia/rtx-3070-ti/nexblood/2026-11-28_1830_fsr3-frame-gen.md` | `teste final.md` |
| **R3** | **Cabeçalho completo:** `data`, `hora`, `nome`, `autor`, `plataforma`, `fork`, `hardware`, `versao`, `estado`, `fps_real`. Opcionais: `fps_exibido` (com frame gen) e `receita` (quando reproduz uma). Copie do [modelo](/colaborar/arquivos#modelo-para-copiar). | todos os campos preenchidos | campo vazio ou faltando |
| **R4** | **Fork no começo:** no campo `fork` e na primeira linha do texto (`**Fork usado:** …`), com versão ou commit. | `GambiarraLauncher, commit 3d65ba2` | "o launcher" |
| **R5** | **Só conta o que foi enviado por PR.** O que ficou no seu PC, num chat ou num print não aparece na pasta nem no site. O título do PR não conta, só os arquivos que estão nele. | PR com os 3 `.md` | "mandei 3 relatórios" no título, com 1 arquivo |
| **R6** | **Todas as mudanças listadas**, com valores exatos. Pode mudar quantas coisas quiser no mesmo `.md`, desde que todas estejam na lista. | `GAMBIARRA_MESH_SCRATCH_MB=32`, `texture_budget_mb = 700` | "mexi em umas opções" |
| **R7** | **Seção "Como isto ajuda outros"** em todo relatório: quem ganha com isso, o que os outros podem repetir e o que muda no projeto. | ver [abaixo](#r7-como-isto-ajuda-outros) | seção ausente |
| **R8** | **Número com unidade e nível de evidência:** Medido, Inferido ou Suposição. | `p90 107 ms (Medido)` | "ficou bem melhor" |
| **R9** | **Logs sanitizados:** sem nome de usuário do Windows, caminhos pessoais ou chaves. Veja o [protocolo, passo 5](/colaborar/protocolo#_5-antes-de-enviar-sanitize-o-log). | `%USERPROFILE%\...` | `C:\Users\Maria\...` |
| **R10** | **Nada do jogo nem de console sob contrato:** sem arquivos do jogo, dumps, executáveis ou material de SDK fechado. | log, CSV, captura de tela | `.exe`, `.dll` do jogo, dump |
| **R11** | **Só a sua pasta.** O PR que mexe só nas suas pastas entra sozinho; o que mexe em qualquer outra coisa passa por revisão. | só `colaboradores/.../seu-login/` | o mesmo PR mexendo em `docs/` |

### R7 · Como isto ajuda outros {#r7-como-isto-ajuda-outros}

Todo relatório termina com esta seção. Ela é o que transforma um teste numa ajuda para quem tem outro PC:

```md
## Como isto ajuda outros

- **Quem ganha:** placas ou plataformas que podem usar isto (ex.: "NVIDIA RTX 30 e 40 com 8 GB ou mais").
- **O que dá para repetir:** o passo que outra pessoa pode copiar, ou "nada, ainda é diagnóstico".
- **O que muda no projeto:** a receita, o estudo ou o problema afetado (ex.: "reforça que frame gen só vale depois de 20–25 fps reais").
```

Um resultado negativo também ajuda: ele evita que outra pessoa perca tempo com a mesma coisa.

## Recomendadas

| Nº | Regra | Por quê |
|---|---|---|
| **C1** | Seguir o [protocolo de testes](/colaborar/protocolo): mesma cena, 300 s, 3 corridas, valor do meio | Assim os números de PCs diferentes se comparam |
| **C2** | Base e teste no mesmo binário, com o mesmo preset e a mesma resolução | Senão a diferença pode ser do build |
| **C3** | Registrar também o que não funcionou (`estado: nao-funciona`) | Vai para [Não funciona](/funciona/nao-funciona) |
| **C4** | Pôr `receita: R-00X` no cabeçalho quando o teste reproduzir uma [receita](/funciona/) | A receita conta a sua reprodução sozinha e sobe de nível |

## Como funciona

- **Aprovação automática:** PR que respeita R1, R2 e R11, de quem está em `colaboradores.json`, é aprovado e juntado sozinho.
- **Pasta só com `README.md`** quer dizer que nada foi enviado ainda.
- **O nome no topo da pasta é o do último commit.** Pode ser de quem revisou, que moveu um arquivo ou completou um campo. A autoria fica no campo `autor` e no histórico do PR.
- **Níveis de confiança**, calculados sozinhos: <Selo nivel="um" /> uma pessoa; <Selo nivel="reproduzido" /> 2 pessoas ou mais; <Selo nivel="consenso" /> 3 pessoas ou mais em placas diferentes; <Selo nivel="divergente" /> na mesma placa, uma conseguiu e outra não. Relato com mais de 90 dias aparece como <Selo nivel="" antigo />.
- **Tudo aparece sozinho na página da [placa](/placas/)**, junto com os relatos de todas as pessoas com a mesma placa.
- **Qualquer tema é aceito.** Veja o que mais falta em [Pedidos de teste](/pedidos).
- **Esqueceu um relatório?** Abra um PR novo só com ele.
- **Nada é revisado duas vezes:** o que já entrou no site fica em [`incorporados.md`](https://github.com/Miaumenu/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/blob/main/colaboradores/incorporados.md).
