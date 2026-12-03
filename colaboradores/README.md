# Colaboradores

**Regras completas (obrigatórias R1–R11 e recomendadas):** https://miaumenu.github.io/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/colaborar/regras


As pastas são separadas por plataforma de hardware:

| Pasta | Para quem testa em |
|---|---|
| [`amd/`](amd/) | GPUs AMD (Radeon) |
| [`nvidia/`](nvidia/) | GPUs NVIDIA (GeForce / RTX) |
| [`intel/`](intel/) | GPUs Intel (Arc / integradas) |
| [`mac/`](mac/) | Mac |

Dentro de cada plataforma fica uma pasta por **placa** (modelo da GPU ou do Mac) e, dentro dela, a pasta de cada **colaborador**, com o login do GitHub:

```
colaboradores/<plataforma>/<placa>/<login>/
```

Exemplo: `colaboradores/nvidia/rtx-4060-ti/juliemantrov/`. O nome da placa vai em minúsculas, com hífen no lugar de espaço (`rtx-4060-ti`, `rx-550`, `arc-a770`, `m2-pro`). Se a pasta da sua placa já existir, crie só a sua pasta dentro dela. Quem testa em mais de uma placa tem uma pasta em cada.

## Só conta o que foi enviado

1. **Relatório só existe para o projeto depois de enviado por PR** para a sua pasta. O que ficou no seu PC, num chat, num print ou numa mensagem não aparece na pasta nem no site.
2. **Envie quantos `.md` quiser**, no mesmo PR ou em PRs separados. Cada arquivo segue este formato:

   ```
   colaboradores/<plataforma>/<placa>/<login>/AAAA-MM-DD_HHMM_nome-curto.md
   ```

   Exemplo: `colaboradores/nvidia/rtx-3070-ti/nexblood/AAAA-MM-DD_HHMM_nome-curto.md`. O título do PR não conta: só os arquivos que estão nele.
3. **Pasta só com `README.md` quer dizer que nada foi enviado ainda.** Ela é criada quando você entra e fica assim até o seu primeiro relatório.
4. **O nome no topo da pasta é do último commit**, não do autor do relatório. Na revisão, o dono ou o Claude podem mover o arquivo para a pasta certa ou completar um campo do cabeçalho (como `fork`), e aí aparece o nome de quem revisou. A autoria do relatório continua sua, no campo `autor` e no histórico do PR.
5. **Esqueceu algum relatório?** Abra um PR novo só com ele. Não precisa mexer no que já entrou.

## Como isto ajuda outros (obrigatório, R7)

Todo relatório termina com a seção `## Como isto ajuda outros`: quem ganha com isso (placas ou plataformas), o que os outros podem repetir e o que muda no projeto (receita, estudo ou problema). Um resultado negativo também ajuda: evita que outra pessoa perca tempo com a mesma coisa.

## Onde o seu relatório aparece

Não precisa pedir: a cada atualização do site, cada relatório entra sozinho na página da placa (`/placas/<placa>`), junto com os de todas as pessoas que testaram a mesma placa. O site calcula o melhor resultado, o nível de confiança (1 relato, reproduzido, consenso, divergente) e o que ainda falta testar. As capacidades de cada placa ficam em [`../dados/placas.json`](../dados/placas.json).

## Aprovação automática

Um pull request é **aprovado e juntado sozinho** quando:

1. o autor do PR está em [`colaboradores.json`](colaboradores.json); e
2. **todos** os arquivos alterados (inclusive renomeados) ficam dentro de `colaboradores/<amd|nvidia|intel|mac>/<placa>/<login-do-autor>/`, com o nome da placa em minúsculas e hífen.

Isso vale também para o primeiro PR, o que cria a pasta. Se o PR mexer em qualquer coisa fora das pastas do próprio autor (o relatório, a pasta de outra pessoa, os workflows), ele segue revisão normal do dono.

O workflow [`colaboradores-auto-aprovar.yml`](../.github/workflows/colaboradores-auto-aprovar.yml) faz essa conferência pela API do GitHub, sem rodar o código do PR.

## Verificação dos colaboradores

O workflow [`colaboradores-verificar.yml`](../.github/workflows/colaboradores-verificar.yml) roda a cada push, a cada PR e todo dia. Ele confere:

- que toda pasta segue `plataforma/placa/login`, com o nome da placa em minúsculas e hífen, e que o login é de alguém de `colaboradores.json`;
- que cada colaborador do repositório no GitHub está em `colaboradores.json`;
- quem ainda não criou pasta (aparece como aviso no resumo do workflow).

Na execução diária, quem foi adicionado como colaborador no GitHub entra sozinho em `colaboradores.json`, e a partir daí já pode criar a própria pasta. Localmente:

```bash
npm run colaboradores
```

```bash
npm run colaboradores:corrigir
```

## Como entrar

1. Peça ao dono do projeto para ser adicionado como colaborador.
2. O login entra em `colaboradores.json` (verificação diária ou `npm run colaboradores:corrigir`).
3. O colaborador abre um PR criando `colaboradores/<plataforma>/<placa>/<login>/README.md`. Ele entra sozinho.

## Como nomear cada arquivo

Todo arquivo `.md` de contribuição (menos o `README.md` da pasta) usa **data, hora e um nome curto** no nome do arquivo:

```
AAAA-MM-DD_HHMM_nome-curto.md
```

Exemplo: `colaboradores/nvidia/rtx-4060-ti/juliemantrov/2026-11-28_1830_fsr3-frame-gen.md`

- **Data e hora:** de quando o teste foi feito, no horário de Brasília, em 24 h.
- **Nome curto:** de 3 a 40 caracteres, só letras minúsculas sem acento, números e hífen. Diz o assunto (`ram-janela-1mib`, `cena-preta-lux`, `frame-gen-afmf`).

Assim cada contribuição tem um identificador único (o nome do arquivo), a lista fica em ordem de data e nada aparece duas vezes no site.

E o arquivo começa com este cabeçalho:

```
---
data: 2026-11-28
hora: "18:30"
nome: fsr3-frame-gen
autor: juliemantrov
plataforma: nvidia
hardware: RTX 4060 Ti 16 GB, i9-11980HK, 24 GB RAM, Windows 11, driver 610.88
fork: GambiarraLauncher, commit 3d65ba2
versao: commit ou release usado
estado: estudo
fps_real: 10.1
fps_exibido: 20.2
---
```

`estado` é um destes: `estudo`, `funcionou-1-maquina`, `confirmado` ou `nao-funciona`. `fps_real` são os quadros reais por segundo no jogo, sem frame gen (`-` se não chegou ao jogo). Opcionais: `fps_exibido` (com frame gen) e `receita: R-00X` quando o teste reproduz uma receita.

O modelo completo, com as seções do texto (o que testei, o que mudei, como reproduzir, resultado, como conferir, como desfazer), está em [`MODELO.md`](MODELO.md).

Um PR com arquivo `.md` fora desse padrão não entra sozinho: vai para revisão até o nome ser corrigido. Imagens, logs e CSVs podem ter qualquer nome, de preferência com o mesmo prefixo do `.md` a que pertencem.

## Diga qual fork foi usado

**Todo relatório diz, logo no começo, qual fork (motor) foi usado no teste.** Números de forks diferentes não se comparam, então isso vem antes de qualquer resultado, em dois lugares:

1. no cabeçalho, no campo `fork`, com o nome e a versão ou o commit. Exemplos: `fork: GambiarraLauncher, commit 3d65ba2`, `fork: AconteseNvidia 0.2.4 (engine-v2)`, `fork: VIctory-NVIDIA, release de 28/11/2026`;
2. na primeira linha do texto, logo abaixo do título: `**Fork usado:** …`.

Se o teste usou mais de um fork, diga todos e qual resultado é de qual.

## O que já entrou no site

Antes de levar uma contribuição para o site, ela é verificada (pela IA e pelo dono) e registrada em [`incorporados.md`](incorporados.md), com o nome do arquivo, a data e a seção do site em que entrou. Assim ninguém revisa ou publica a mesma coisa duas vezes.

`npm run colaboradores` lista as contribuições novas, ainda fora de `incorporados.md`, e avisa quando dois arquivos usam o mesmo nome curto.

## Regras de conteúdo

- Nada de material de console sob contrato, dumps, executáveis ou arquivos do jogo.
- Logs só sanitizados: sem nomes de usuário do Windows, caminhos pessoais ou chaves.
- Relatórios de hardware trazem versão/commit, driver, sistema, capacidades consultadas e resultado.
