// Aprova e junta um PR quando o autor é colaborador e só mexeu na própria pasta.
// Roda no workflow colaboradores-auto-aprovar.yml (pull_request_target).
// Não executa nada do PR: só lê a lista de arquivos pela API.
// Teste local: node scripts/auto-aprovar.mjs --teste
import { readFileSync } from 'node:fs';

export function decidir(autor, arquivos, lista) {
  const login = autor.toLowerCase();
  if (!lista.map((l) => l.toLowerCase()).includes(login)) {
    return { ok: false, motivo: `${autor} não está em colaboradores/colaboradores.json` };
  }
  if (arquivos.length === 0) return { ok: false, motivo: 'PR sem arquivos' };
  const prefixo = `colaboradores/${login}/`;
  const fora = [];
  for (const f of arquivos) {
    for (const caminho of [f.filename, f.previous_filename].filter(Boolean)) {
      const normal = caminho.toLowerCase();
      if (!normal.startsWith(prefixo) || normal.includes('/../') || normal.includes('\\')) fora.push(caminho);
    }
  }
  if (fora.length) return { ok: false, motivo: `arquivos fora de ${prefixo}: ${fora.join(', ')}` };
  return { ok: true, motivo: `todos os ${arquivos.length} arquivo(s) estão em ${prefixo}` };
}

async function api(caminho, opcoes = {}) {
  const r = await fetch(`https://api.github.com${caminho}`, {
    ...opcoes,
    headers: {
      authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      accept: 'application/vnd.github+json',
      'content-type': 'application/json',
    },
  });
  if (!r.ok) throw new Error(`${opcoes.method || 'GET'} ${caminho}: HTTP ${r.status} ${await r.text()}`);
  return r.status === 204 ? null : r.json();
}

async function principal() {
  const repo = process.env.GITHUB_REPOSITORY;
  const numero = process.env.PR_NUMBER;
  const autor = process.env.PR_AUTHOR;
  const lista = JSON.parse(readFileSync('colaboradores/colaboradores.json', 'utf-8'));

  const arquivos = [];
  for (let pagina = 1; ; pagina++) {
    const itens = await api(`/repos/${repo}/pulls/${numero}/files?per_page=100&page=${pagina}`);
    arquivos.push(...itens);
    if (itens.length < 100) break;
  }
  const d = decidir(autor, arquivos, lista);
  console.log(`PR #${numero} de ${autor}: ${d.ok ? 'aprovar' : 'revisão normal'} (${d.motivo})`);
  if (!d.ok) return;

  await api(`/repos/${repo}/pulls/${numero}/reviews`, {
    method: 'POST',
    body: JSON.stringify({ event: 'APPROVE', body: `Aprovado automaticamente: ${d.motivo}.` }),
  });
  await api(`/repos/${repo}/pulls/${numero}/merge`, {
    method: 'PUT',
    body: JSON.stringify({ merge_method: 'squash' }),
  });
  console.log('aprovado e juntado.');
}

function teste() {
  const lista = ['juliemantrov'];
  const casos = [
    ['juliemantrov', [{ filename: 'colaboradores/juliemantrov/notas.md' }], true],
    ['JulieMantrov', [{ filename: 'colaboradores/juliemantrov/a/b.png' }], true],
    ['juliemantrov', [{ filename: 'colaboradores/juliemantrov/x.md' }, { filename: 'src/sections/01-introducao.html' }], false],
    ['juliemantrov', [{ filename: 'colaboradores/outro/x.md' }], false],
    ['juliemantrov', [{ filename: 'colaboradores/juliemantrov/x.md', previous_filename: 'README.md' }], false],
    ['juliemantrov', [{ filename: 'colaboradores/juliemantrov/../../vite.config.js' }], false],
    ['estranho', [{ filename: 'colaboradores/estranho/x.md' }], false],
    ['juliemantrov', [{ filename: '.github/workflows/pages.yml' }], false],
  ];
  let falhas = 0;
  for (const [autor, arquivos, esperado] of casos) {
    const d = decidir(autor, arquivos, lista);
    const certo = d.ok === esperado;
    if (!certo) falhas++;
    console.log(`${certo ? 'ok  ' : 'ERRO'} ${autor} ${arquivos.map((f) => f.filename).join(' + ')} → ${d.ok ? 'aprova' : 'revisão'} (${d.motivo})`);
  }
  process.exit(falhas ? 1 : 0);
}

if (process.argv.includes('--teste')) teste();
else principal().catch((e) => { console.error(e.message); process.exit(1); });
