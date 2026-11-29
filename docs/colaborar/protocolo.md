---
title: Protocolo de testes
---

# Protocolo de testes

As regras obrigatórias estão em [Regras](/colaborar/regras); esta página é o passo a passo do teste.

Um roteiro único para todo mundo testar do mesmo jeito, na própria máquina. Seguindo os mesmos passos, os resultados de uma RX 550, de uma RTX 4060 Ti e de uma Arc podem ser comparados lado a lado.

::: tip Resumo em uma linha
Registre a máquina → rode a **base** 3 vezes → faça suas mudanças → rode o **teste** 3 vezes → compare mediano e p90 → sanitize o log → salve com o [modelo](/colaborar/arquivos).
:::

## Regras de ouro

1. **Liste todas as mudanças** com valores exatos ([R6](/colaborar/regras)). Pode mudar quantas coisas quiser no mesmo teste.
2. **Base e teste no mesmo binário**, na mesma cena, com o mesmo preset e a mesma resolução.
3. **Três corridas de cada lado.** Use o valor do meio, não o melhor.
4. **Sem ferramentas de tempo nos números de fps.** `GAMBIARRA_GPU_TIMING` e a debug layer deixam o quadro mais lento; use-as só para achar onde o tempo vai, em corridas separadas.
5. **Mesmas condições do PC:** carregador ligado (notebook), plano de energia em alto desempenho, sem gravação de tela, navegador e launchers fechados.
6. **Anote tudo antes**, não depois: fork, commit, driver, variáveis.

## 0. Antes de começar

| Item | Como conferir | Por quê |
|---|---|---|
| Fork e commit | `git log -1 --oneline` na pasta do fork | Vai no começo do relatório |
| Windows e driver | `winver` e o painel do driver | Driver muda tradução e cache |
| Agility SDK | [R-001](/funciona/r-001-agility-sdk) | Sem SM 6.6 a tela fica preta |
| DLLs reais | [R-002](/funciona/r-002-dlls-reais) | Vídeos de abertura |
| Pasta de cache fora do checkout | `GAMBIARRA_CACHE_DIR` | Política de assets; nada do jogo no repositório |
| ReBAR | Painel do driver ou GPU-Z | Muda o caminho da memória |

```powershell
$env:GAMBIARRA_CACHE_DIR = "$env:LOCALAPPDATA\GambiarraLauncher\cache"
```

## 1. Registre a máquina

```powershell
.\target\diag\gambiarra-cli.exe preset show > maquina.txt
```

Guarde do resultado: **Shader Model**, **mesh shaders**, **tamanho de onda** (`WaveLaneCountMin/Max`), **ReBAR** e **UMA**. Junte placa e VRAM, CPU, RAM total e versão do Windows. Isso vai no campo `hardware` do cabeçalho.

## 2. A corrida padrão

Todos usam a mesma cena e o mesmo tempo: **cena de abertura, entrada fixa pelo pad virtual, 300 s**.

```powershell
cargo build --profile diag -p gambiarra-cli --features diagnostics
$env:GAMBIARRA_KEYS = '40:Enter'
$env:GAMBIARRA_LOG  = 'info'
.\target\diag\gambiarra-cli.exe run 'C:\caminho\para\game_scarlett_master.exe' --execute *> corrida-base-1.log
```

- O primeiro boot grava o cache de pipelines e é mais lento. **Descarte a primeira corrida** depois de trocar driver, fork ou preset.
- Para cada corrida, um log com nome próprio: `corrida-base-1.log`, `corrida-base-2.log`, `corrida-teste-1.log`…
- Placa de 2 GB: comece pelo [perfil low](/funciona/r-005-perfil-low), senão a corrida estoura memória antes dos 300 s.

## 3. Os testes padrão

Faça na ordem. Se um passo falhar, pare nele e registre: isso já é um resultado.

| # | Teste | Passou se… | O que anotar |
|---|---|---|---|
| **T1** | Abrir até a tela inicial | Chega ao menu sem travar | Se travar: momento, últimas linhas do log ([Problemas comuns](/problemas/)) |
| **T2** | Corrida padrão de 300 s, 3 vezes | Termina sem `E_OUTOFMEMORY`, TDR ou device removed | fps real, quadro mediano e p90 (ms), RAM do processo, VRAM |
| **T3** | Cena preta | Imagem visível no mundo | Se preta: coluna `lux` do [light probe](/funciona/r-006-light-probe) |
| **T4** | Sessão longa, 12 min | Nada acima de 150 ms depois do 1º minuto; RAM estável | Pico de RAM e em que minuto; travadas |
| **T5** | Sua mudança | Mediano ou p90 melhor nas 3 corridas, imagem igual | Antes × depois, com a variável exata |

O T5 é o seu experimento: uma [receita](/funciona/) que você quer reproduzir, um [pedido de teste](/pedidos) ou uma ideia nova.

## 4. Como medir

| Medida | Definição | Cuidado |
|---|---|---|
| **fps real** | Quadros que o título realmente produziu por segundo | Com frame gen, o fps exibido dobra; anote os dois e compare só o real |
| **Quadro mediano (ms)** | Metade dos quadros abaixo, metade acima | É o número principal; 33,3 ms = 30 fps |
| **p90 (ms)** | 90% dos quadros abaixo deste valor | Mostra as travadas que a média esconde |
| **RAM do processo (GB)** | Memória privada no Gerenciador de Tarefas ou contadores do Windows | Anote o pico, não o começo |
| **VRAM (GB)** | Memória dedicada da GPU em uso | Na placa de 2 GB, é o que mais limita |

Ignore o primeiro minuto (carregamento e compilação). Para os tempos de quadro, use a linha de quadros do log do launcher; o [PresentMon](https://github.com/GameTechDev/PresentMon), ferramenta pública, serve para conferir.

**Metas de referência:** mediano ≤ 50 ms (20 fps) como primeiro degrau; ≤ 33,3 ms (30 fps) como objetivo do projeto; nenhum quadro acima de 150 ms depois do primeiro minuto.

## 5. Antes de enviar: sanitize o log

Logs públicos não podem ter seu nome de usuário, caminhos pessoais ou chaves.

```powershell
(Get-Content corrida-base-1.log) `
  -replace [regex]::Escape($env:USERPROFILE), '%USERPROFILE%' `
  -replace [regex]::Escape($env:USERNAME), 'usuario' |
  Set-Content corrida-base-1.limpo.log
```

Confira o arquivo limpo antes de subir. Mande só as linhas que provam o resultado, não o log inteiro.

## 6. Registre o resultado

1. Copie o [modelo](/colaborar/arquivos) para `colaboradores/<plataforma>/<placa>/<seu-login>/AAAA-MM-DD_HHMM_nome-curto.md`.
2. **Primeira linha do texto: o fork usado**, com commit.
3. Preencha a tabela **Antes × Depois** com o valor do meio das 3 corridas.
4. Marque o nível de evidência: **Medido**, **Inferido** ou **Suposição**.
5. Escolha o `estado`:

| Estado | Quando |
|---|---|
| `estudo` | Ainda testando, ou resultado sem conclusão |
| `funcionou-1-maquina` | Melhorou nas 3 corridas na sua máquina |
| `confirmado` | Você reproduziu uma receita que já funcionou em **outro** hardware |
| `nao-funciona` | Não mudou ou piorou. Também é resultado e vai para [Não funciona](/funciona/nao-funciona) |

6. Escreva a seção **Como isto ajuda outros** ([R7](/colaborar/regras#r7-como-isto-ajuda-outros)): quem ganha, o que dá para repetir e o que muda no projeto.
7. Abra o PR. Se mexe só na sua pasta, entra sozinho.

## Segurança

- Teste com o save que você tem; algumas variáveis de diagnóstico podem travar o jogo no meio.
- `GAMBIARRA_FORCE_LUX` e `GAMBIARRA_SKIP_PASSES` são só diagnóstico: nunca deixe ligadas numa corrida de fps.
- Se a tela travar por mais de alguns segundos (TDR), feche o processo pelo Gerenciador de Tarefas e anote o momento.
- Nada de arquivos do jogo, dumps ou executáveis no repositório.
