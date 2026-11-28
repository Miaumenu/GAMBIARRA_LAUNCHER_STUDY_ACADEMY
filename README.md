# GambiarraLauncher · Study Academy

Relatório técnico do **GambiarraLauncher**, a camada de compatibilidade que executa um título de Xbox Series em PC Windows. Ele reúne as medições numa Radeon RX 550 (2 GB) e numa RTX 3060 Ti (8 GB), as hipóteses com nível de evidência, o roteiro de ataque e as fontes públicas de cada problema.

**Site:** https://miaumenu.github.io/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/

**Pautas:** os temas em que estamos trabalhando, por temperatura (🔥 Quente, 🌡️ Morno, ❄️ Frio, 🧊 Gelado), estão em [`PAUTAS.md`](PAUTAS.md). Qualquer contribuição é aceita, mesmo fora da lista. Meta: 30 fps reais em todo hardware que conseguirmos.

## Rodar no seu PC

Precisa do Node.js 18 ou mais novo.

```bash
npm install
```

```bash
npm run dev
```

Abre o relatório em `http://localhost:5173/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/` e recarrega sozinho ao salvar uma seção.

```bash
npm run build
```

Gera o site estático em `dist/`. `npm run preview` serve esse build.

## Onde fica cada parte

| Caminho | O quê |
|---|---|
| `index.html` | Esqueleto da página. As seções entram no lugar de `<!-- SECOES -->`. |
| `src/sections/NN-nome.html` | Uma seção do relatório por arquivo, montadas em ordem de nome no build (`vite.config.js`). |
| `src/sections/11-tracker.html` | Tracker de testes na RTX. Contém o painel automático entre `<!-- TRACKER:INICIO -->` e `<!-- TRACKER:FIM -->`. |
| `src/styles/tokens.css` | Cores do tema claro e escuro. |
| `src/styles/article.css` | Tipografia, tabelas, notas e figuras. |
| `colaboradores/` | Pastas por plataforma (`amd`, `nvidia`, `intel`, `mac`), com uma pasta por colaborador e aprovação automática ([regras](colaboradores/README.md)). |
| `scripts/` | Verificação de colaboradores e aprovação automática de PRs. |
| `.github/workflows/` | Publicação no Pages e automação de colaboradores. |

## Editar o relatório

- Edite só a seção que mudou em `src/sections/`. O texto é HTML puro e usa as classes do `article.css` (`note`, `tbl`, `ev m`/`i`/`s`/`t`/`l`, `side amd`/`nv`/`both`).
- O script `tracker/Atualizar-Tracker.ps1` deve gravar o painel em `src/sections/11-tracker.html`, entre os mesmos marcadores.
- Um push na `main` publica o site automaticamente.

## Regra de procedência

Nenhum material de console sob contrato, dump, executável ou arquivo derivado do jogo entra neste repositório. Todo código e toda citação técnica vêm de fontes públicas, conferidas pela URL (seções 7 e 12 do relatório).

## Configurações que o dono precisa ligar uma vez

1. **Settings → Pages → Build and deployment → Source: GitHub Actions.** Sem isso o site não é publicado.
2. **Settings → Actions → General → Workflow permissions:** "Read and write permissions" e marcar "Allow GitHub Actions to create and approve pull requests". Sem isso a aprovação automática dos colaboradores e a criação de pastas não funcionam.
3. **Settings → Collaborators:** adicionar cada colaborador. A verificação diária põe o login em `colaboradores/colaboradores.json`, e ele cria a própria pasta.

## Colaboradores

As pastas são separadas por plataforma: `colaboradores/amd/`, `nvidia/`, `intel/` e `mac/`. Cada colaborador cria a própria pasta com o login do GitHub dentro da plataforma em que testa (`colaboradores/<plataforma>/<login>/`). PRs que mexem só nas próprias pastas são aprovados e juntados sozinhos; o resto passa por revisão. Detalhes em [`colaboradores/README.md`](colaboradores/README.md).
