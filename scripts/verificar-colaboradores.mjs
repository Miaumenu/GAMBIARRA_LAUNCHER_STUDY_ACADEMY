// Confere que todo colaborador tem pasta em colaboradores/<login>/ e vice-versa.
// Uso: node scripts/verificar-colaboradores.mjs [--corrigir]
//   --corrigir  cria pastas e README que faltarem e atualiza colaboradores.json.
// No GitHub Actions (GITHUB_TOKEN e GITHUB_REPOSITORY definidos), também lista os
// colaboradores do repositório pela API e exige pasta para cada um (menos o dono).
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const PASTA = 'colaboradores';
const LISTA = join(PASTA, 'colaboradores.json');
const corrigir = process.argv.includes('--corrigir');

const minusc = (s) => s.toLowerCase();
let lista = JSON.parse(readFileSync(LISTA, 'utf-8')).map(minusc);
const pastas = readdirSync(PASTA).filter((n) => statSync(join(PASTA, n)).isDirectory()).map(minusc);

async function colaboradoresDoGitHub() {
  const token = process.env.GITHUB_TOKEN;
  const repo = process.env.GITHUB_REPOSITORY;
  if (!token || !repo) return null;
  const dono = minusc(repo.split('/')[0]);
  const logins = [];
  for (let pagina = 1; ; pagina++) {
    const r = await fetch(`https://api.github.com/repos/${repo}/collaborators?affiliation=all&per_page=100&page=${pagina}`, {
      headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json' },
    });
    if (!r.ok) {
      console.warn(`aviso: não deu para listar colaboradores pela API (HTTP ${r.status}); conferindo só a lista local.`);
      return null;
    }
    const itens = await r.json();
    logins.push(...itens.map((c) => minusc(c.login)));
    if (itens.length < 100) break;
  }
  return logins.filter((l) => l !== dono && !l.endsWith('[bot]'));
}

const problemas = [];
const github = await colaboradoresDoGitHub();
if (github) {
  for (const login of github) if (!lista.includes(login)) {
    problemas.push(`${login}: colaborador no GitHub sem entrada em ${LISTA}`);
    if (corrigir) lista.push(login);
  }
}
for (const login of lista) {
  const readme = join(PASTA, login, 'README.md');
  if (!existsSync(readme)) {
    problemas.push(`${login}: falta ${readme}`);
    if (corrigir) {
      mkdirSync(join(PASTA, login), { recursive: true });
      writeFileSync(readme, `# ${login}\n\nPasta de **${login}**. Tudo o que for enviado por PR alterando só arquivos desta pasta é aprovado e juntado automaticamente.\n\nVeja as regras em [\`../README.md\`](../README.md).\n`);
    }
  }
}
for (const p of pastas) if (!lista.includes(p)) {
  problemas.push(`${p}: pasta sem entrada em ${LISTA}`);
  if (corrigir) lista.push(p);
}

if (corrigir) {
  lista = [...new Set(lista)].sort();
  writeFileSync(LISTA, JSON.stringify(lista, null, 2) + '\n');
}

if (problemas.length === 0) {
  console.log(`ok: ${lista.length} colaborador(es), todos com pasta: ${lista.join(', ')}`);
} else {
  console.log(problemas.map((p) => '- ' + p).join('\n'));
  if (corrigir) console.log('corrigido: pastas e lista atualizadas.');
  else { console.error('Rode "npm run colaboradores:corrigir" para criar o que falta.'); process.exit(1); }
}
