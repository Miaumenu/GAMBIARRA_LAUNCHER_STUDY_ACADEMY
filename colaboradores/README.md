# Colaboradores

As pastas são separadas por plataforma de hardware:

| Pasta | Para quem testa em |
|---|---|
| [`amd/`](amd/) | GPUs AMD (Radeon) |
| [`nvidia/`](nvidia/) | GPUs NVIDIA (GeForce / RTX) |
| [`intel/`](intel/) | GPUs Intel (Arc / integradas) |
| [`mac/`](mac/) | Mac |

Cada colaborador cria **a própria pasta**, com o login do GitHub, dentro da plataforma em que testa: `colaboradores/<plataforma>/<login>/`. Quem testa em mais de uma plataforma pode ter uma pasta em cada uma.

## Aprovação automática

Um pull request é **aprovado e juntado sozinho** quando:

1. o autor do PR está em [`colaboradores.json`](colaboradores.json); e
2. **todos** os arquivos alterados (inclusive renomeados) ficam dentro de `colaboradores/amd|nvidia|intel|mac/<login-do-autor>/`.

Isso vale também para o primeiro PR, o que cria a pasta. Se o PR mexer em qualquer coisa fora das pastas do próprio autor (o relatório, a pasta de outra pessoa, os workflows), ele segue revisão normal do dono.

O workflow [`colaboradores-auto-aprovar.yml`](../.github/workflows/colaboradores-auto-aprovar.yml) faz essa conferência pela API do GitHub, sem rodar o código do PR.

## Verificação dos colaboradores

O workflow [`colaboradores-verificar.yml`](../.github/workflows/colaboradores-verificar.yml) roda a cada push, a cada PR e todo dia. Ele confere:

- que toda pasta pessoal está numa das quatro plataformas e pertence a alguém de `colaboradores.json`;
- que cada colaborador do repositório no GitHub (Settings → Collaborators) está em `colaboradores.json`;
- quem ainda não criou pasta (aparece como aviso no resumo do workflow).

Na execução diária, quem foi adicionado como colaborador no GitHub entra sozinho em `colaboradores.json`, e a partir daí já pode criar a própria pasta. Localmente:

```bash
npm run colaboradores
```

```bash
npm run colaboradores:corrigir
```

## Como entrar

1. O dono adiciona o login em Settings → Collaborators.
2. O login entra em `colaboradores.json` (verificação diária ou `npm run colaboradores:corrigir`).
3. O colaborador abre um PR criando `colaboradores/<plataforma>/<login>/README.md`. Ele entra sozinho.

## Regras de conteúdo

- Nada de material de console sob contrato, dumps, executáveis ou arquivos do jogo.
- Logs só sanitizados: sem nomes de usuário do Windows, caminhos pessoais ou chaves.
- Relatórios de hardware trazem versão/commit, driver, sistema, capacidades consultadas e resultado.
