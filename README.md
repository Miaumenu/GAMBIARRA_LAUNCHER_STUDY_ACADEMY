# GambiarraLauncher · Study Academy

Estudos abertos do **GambiarraLauncher**, a camada de compatibilidade que executa um título de Xbox Series em PC Windows. Ele reúne as medições numa Radeon RX 550 (2 GB) e numa RTX 3060 Ti (8 GB), as hipóteses com nível de evidência, o roteiro de ataque e as fontes públicas de cada problema.

**Site:** https://miaumenu.github.io/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/

**Meta:** 30 fps reais em todo hardware que conseguirmos. Qualquer contribuição é aceita.

## Comece aqui

- **Quer repetir algo que já deu certo?** Veja [O que funciona](https://miaumenu.github.io/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/funciona/): receitas com passo a passo, resultado esperado, como conferir e como desfazer.
- **Quer saber o que não adianta tentar?** [Não funciona](https://miaumenu.github.io/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/funciona/nao-funciona).
- **Quer os detalhes técnicos?** O resto do site são os [estudos em andamento](https://miaumenu.github.io/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/estudos/visao-geral), feitos por pessoas com hardwares diferentes e o mesmo objetivo.
- **Tem uma placa e quer saber o que já foi testado nela?** [Placas](https://miaumenu.github.io/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/placas/).
- **Quer ajudar?** Veja os [pedidos de teste](https://miaumenu.github.io/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/pedidos) e [Como participar](https://miaumenu.github.io/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/colaborar/).

## Rodar o site no seu PC

Precisa do Node.js 18 ou mais novo.

```bash
npm install
```

```bash
npm run dev
```

Abre o site em `http://localhost:5173/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/` e recarrega sozinho ao salvar uma página.

```bash
npm run build
```

Gera o site estático em `docs/.vitepress/dist/`. `npm run preview` serve esse build.

## Onde fica cada parte

O site é feito com [VitePress](https://vitepress.dev): barra lateral, índice "Nesta página", busca e tema claro/escuro.

| Caminho | O quê |
|---|---|
| `docs/index.md` | Página inicial. |
| `docs/funciona/` | Receitas do que funciona (R-001…) e a lista do que não funciona. |
| `docs/estudos/` | O relatório, um capítulo por arquivo. |
| `docs/devkit/` | Estudo do devkit (parte pública do Xbox GDK): visão geral, fontes públicas e um estudo para AMD, NVIDIA e Intel. |
| `docs/estudos/painel-tracker.html` | Painel automático do tracker, entre `<!-- TRACKER:INICIO -->` e `<!-- TRACKER:FIM -->`. |
| `docs/placas/` | Uma página por placa, gerada dos relatórios (`[placa].md`). |
| `docs/pedidos.md` | Pedidos de teste, gerados dos relatórios. |
| `dados/placas.json`, `dados/receitas.json` | Ficha de cada placa (capacidades) e de cada receita (para quais placas vale). |
| `scripts/relatorios.mjs` | Lê os relatórios e monta placas, confiança, pedidos, `dados.json` e `llms.txt`. |
| `docs/hardware.md`, `docs/referencias.md` | Hardware testado e referências. |
| `docs/colaborar/` | Como participar, modelo de arquivo e lista de colaboradores (gerada das pastas). |
| `docs/.vitepress/config.mts` | Menu, barras laterais e busca. |
| `docs/.vitepress/theme/custom.css` | Cores, fontes, tabelas, notas, selos e gráficos. |
| `colaboradores/` | Pastas por plataforma (`amd`, `nvidia`, `intel`, `mac`), depois por placa e por colaborador, com aprovação automática ([regras](colaboradores/README.md)). |
| `scripts/` | Verificação de colaboradores e aprovação automática de PRs. |
| `.github/workflows/` | Publicação no Pages e automação de colaboradores. |

## Editar o site

- Cada página é um `.md`. Os capítulos de estudo trazem tabelas e figuras em HTML com as classes do `custom.css` (`note`, `tbl`, `ev m`/`i`/`s`/`t`/`l`, `side amd`/`nv`/`both`, `st`).
- Página nova entra na barra lateral pelo `docs/.vitepress/config.mts`.
- O script `tracker/Atualizar-Tracker.ps1` deve gravar o painel em `docs/estudos/painel-tracker.html`, entre os mesmos marcadores.
- Um push na `main` publica o site automaticamente.

## Regra de procedência

Nenhum material de console sob contrato, dump, executável ou arquivo derivado do jogo entra neste repositório. Todo código e toda citação técnica vêm de fontes públicas, conferidas pela URL (seções 7 e 12 do relatório).

## Colaboradores

As pastas são separadas por plataforma: `colaboradores/amd/`, `nvidia/`, `intel/` e `mac/`. Dentro de cada uma fica uma pasta por placa e, dentro dela, a pasta de cada colaborador com o login do GitHub (`colaboradores/<plataforma>/<placa>/<login>/`, por exemplo `colaboradores/nvidia/rtx-4060-ti/juliemantrov/`). PRs que mexem só nas próprias pastas são aprovados e juntados sozinhos; o resto passa por revisão. Detalhes em [`colaboradores/README.md`](colaboradores/README.md).

## Dados para IA

A cada publicação o site gera [`dados.json`](https://miaumenu.github.io/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/dados.json) (todos os relatórios, placas, receitas e níveis de confiança) e [`llms.txt`](https://miaumenu.github.io/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/llms.txt) (o mesmo em texto curto). Uma IA lê um desses arquivos e sabe quem testou o quê, em qual placa, com qual fork e com que confiança.
