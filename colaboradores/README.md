# Colaboradores

Cada colaborador tem uma pasta com o próprio login do GitHub: `colaboradores/<login>/`.

## Aprovação automática

Um pull request é **aprovado e juntado sozinho** quando:

1. o autor do PR está em [`colaboradores.json`](colaboradores.json); e
2. **todos** os arquivos alterados (inclusive renomeados) ficam dentro de `colaboradores/<login-do-autor>/`.

Se o PR mexer em qualquer coisa fora da própria pasta (o relatório, outra pasta, os workflows), ele segue revisão normal do dono.

O workflow [`colaboradores-auto-aprovar.yml`](../.github/workflows/colaboradores-auto-aprovar.yml) faz essa conferência pela API do GitHub, sem rodar o código do PR.

## Verificação de que todos têm pasta

O workflow [`colaboradores-verificar.yml`](../.github/workflows/colaboradores-verificar.yml) roda a cada push, a cada PR e todo dia. Ele confere:

- que cada nome de `colaboradores.json` tem pasta com `README.md`;
- que toda pasta está na lista;
- que cada colaborador do repositório no GitHub (Settings → Collaborators) tem pasta.

Na execução diária, o que faltar é criado e commitado automaticamente. Localmente:

```bash
npm run colaboradores
```

```bash
npm run colaboradores:corrigir
```

## Como entrar

1. O dono adiciona o login em Settings → Collaborators (ou o colaborador pede numa issue).
2. A verificação diária cria `colaboradores/<login>/` e atualiza `colaboradores.json`, ou o dono roda `npm run colaboradores:corrigir`.
3. A partir daí, PRs só dentro da própria pasta entram sozinhos.

## Regras de conteúdo

- Nada de material de console sob contrato, dumps, executáveis ou arquivos do jogo.
- Logs só sanitizados (sem nomes de usuário, caminhos pessoais ou chaves).
- Relatórios de hardware seguem o modelo de `_TEMPLATE.md` do GambiarraLauncher: versão/commit, driver, Windows, capacidades consultadas e resultado.

## Lista atual

| Login | Pasta |
|---|---|
| juliemantrov | [`juliemantrov/`](juliemantrov/) |
