// Confere as pastas de colaboradores: colaboradores/<plataforma>/<placa>/<login>/.
// Uso: node scripts/verificar-colaboradores.mjs [--corrigir]
//   --corrigir  acrescenta a colaboradores.json quem é colaborador no GitHub e ainda não está lá.
// No GitHub Actions (GITHUB_TOKEN e GITHUB_REPOSITORY definidos), também lista os
// colaboradores do repositório pela API (menos o dono).
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { nomeMdValido, PLACA } from './auto-aprovar.mjs';

export const PLATAFORMAS = ['amd', 'nvidia', 'intel', 'mac'];
const PASTA = 'colaboradores';
const LISTA = join(PASTA, 'colaboradores.json');
const corrigir = process.argv.includes('--corrigir');
const minusc = (s) => s.toLowerCase();
const ehPasta = (p) => existsSync(p) && statSync(p).isDirectory();

let lista = JSON.parse(readFileSync(LISTA, 'utf-8')).map(minusc);
const erros = [];
const avisos = [];

// Pastas na raiz de colaboradores/ só podem ser as plataformas.
for (const n of readdirSync(PASTA)) {
  if (ehPasta(join(PASTA, n)) && !PLATAFORMAS.includes(n)) erros.push(`colaboradores/${n}/: pasta fora das plataformas (${PLATAFORMAS.join(', ')})`);
}
for (const p of PLATAFORMAS) if (!ehPasta(join(PASTA, p))) erros.push(`colaboradores/${p}/: plataforma sem pasta`);

// Pastas: colaboradores/<plataforma>/<placa>/<login>/. Placa em minúsculas com hífen;
// login de alguém da lista. Cada par (placa, login) vira uma "pasta pessoal".
const comPasta = new Set();
const pessoais = []; // { p, placa, login, dir }
for (const p of PLATAFORMAS) {
  if (!ehPasta(join(PASTA, p))) continue;
  for (const placa of readdirSync(join(PASTA, p))) {
    const dPlaca = join(PASTA, p, placa);
    if (!ehPasta(dPlaca)) continue;
    if (!PLACA.test(placa)) erros.push(`colaboradores/${p}/${placa}/: nome da placa só com minúsculas, números e hífen (ex.: rtx-4060-ti)`);
    for (const login of readdirSync(dPlaca)) {
      const dLogin = join(dPlaca, login);
      if (!ehPasta(dLogin)) { if (login !== 'README.md') erros.push(`colaboradores/${p}/${placa}/${login}: arquivo solto; ponha dentro da pasta do seu login`); continue; }
      if (login !== minusc(login)) erros.push(`colaboradores/${p}/${placa}/${login}/: use o login em minúsculas`);
      if (!lista.includes(minusc(login))) erros.push(`colaboradores/${p}/${placa}/${login}/: ${login} não está em ${LISTA}`);
      comPasta.add(minusc(login));
      pessoais.push({ p, placa, login, dir: dLogin });
    }
  }
}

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
    if (!r.ok) { avisos.push(`não deu para listar colaboradores pela API (HTTP ${r.status}); conferida só a lista local`); return null; }
    const itens = await r.json();
    logins.push(...itens.map((c) => minusc(c.login)));
    if (itens.length < 100) break;
  }
  return logins.filter((l) => l !== dono && !l.endsWith('[bot]'));
}

// Contribuições .md: nome AAAA-MM-DD_HHMM_nome-curto.md, cabeçalho com os campos e,
// para organizar o site, quais ainda não estão em colaboradores/incorporados.md.
const CAMPOS = ['data', 'hora', 'nome', 'autor', 'plataforma', 'fork', 'hardware', 'versao', 'estado', 'fps_real'];
const ESTADOS = ['estudo', 'funcionou-1-maquina', 'confirmado', 'nao-funciona'];
const TIPOS = ['teste', 'diagnostico', 'solucao', 'engenharia-reversa', 'levantamento'];
const incorporados = existsSync(join(PASTA, 'incorporados.md')) ? readFileSync(join(PASTA, 'incorporados.md'), 'utf-8') : '';
const novos = [];
const fichas = existsSync(join('dados', 'placas.json')) ? JSON.parse(readFileSync(join('dados', 'placas.json'), 'utf-8')) : {};
const semFicha = new Set();
const porNome = new Map();
function arquivosMd(dir) {
  const saida = [];
  for (const n of readdirSync(dir)) {
    const c = join(dir, n);
    if (ehPasta(c)) saida.push(...arquivosMd(c));
    else if (n.toLowerCase().endsWith('.md') && n !== 'README.md') saida.push(c);
  }
  return saida;
}
for (const { p, login, dir } of pessoais) {
  {
    for (const caminho of arquivosMd(dir)) {
      const rel = caminho.split('\\').join('/');
      const base = rel.split('/').pop();
      if (!nomeMdValido(base)) { erros.push(`${rel}: nome fora do padrão AAAA-MM-DD_HHMM_nome-curto.md`); continue; }
      const texto = readFileSync(caminho, 'utf-8');
      const cab = texto.match(/^---\r?\n([\s\S]*?)\r?\n---/);
      const campos = Object.fromEntries((cab ? cab[1] : '').split(/\r?\n/).map((l) => l.match(/^(\w+):\s*(.*)$/)).filter(Boolean).map((m) => [m[1], m[2].replace(/^"|"$/g, '').trim()]));
      const faltam = CAMPOS.filter((c) => !campos[c]);
      if (faltam.length) avisos.push(`${rel}: cabeçalho sem ${faltam.join(', ')}`);
      if (!/^##\s+Como isto ajuda outros/mi.test(texto)) avisos.push(`${rel}: falta a seção "## Como isto ajuda outros" (R7)`);
      if (campos.receita && campos.receita !== '-' && !/^R-\d{3}$/.test(campos.receita)) avisos.push(`${rel}: receita "${campos.receita}" não é R-00X`);
      if (campos.fps_real && campos.fps_real !== '-' && !Number.isFinite(Number(campos.fps_real.replace(',', '.')))) avisos.push(`${rel}: fps_real "${campos.fps_real}" não é número nem "-"`);
      const placaRel = rel.split('/')[2]; if (!fichas[placaRel]) semFicha.add(placaRel);
      if (campos.estado && !ESTADOS.includes(campos.estado)) avisos.push(`${rel}: estado "${campos.estado}" não é um de ${ESTADOS.join(', ')}`);
      if (campos.tipo && !TIPOS.includes(campos.tipo)) avisos.push(`${rel}: tipo "${campos.tipo}" não é um de ${TIPOS.join(', ')}`);
      if (campos.plataforma && campos.plataforma !== p) avisos.push(`${rel}: plataforma "${campos.plataforma}" diferente da pasta ${p}`);
      if (campos.autor && minusc(campos.autor) !== minusc(login)) avisos.push(`${rel}: autor "${campos.autor}" diferente da pasta ${login}`);
      const curto = base.slice(16, -3);
      porNome.set(curto, [...(porNome.get(curto) || []), rel]);
      if (!incorporados.includes(base)) novos.push(rel);
    }
  }
}
for (const [curto, lista2] of porNome) if (lista2.length > 1) avisos.push(`nome curto "${curto}" repetido em: ${lista2.join(', ')} (confira se não é a mesma coisa)`);
for (const pl of semFicha) avisos.push(`placa "${pl}" sem ficha em dados/placas.json (o site não sabe quais receitas valem para ela)`);
for (const n of novos.sort()) avisos.push(`ainda sem triagem (já aparece na página da placa): ${n}`);

const github = await colaboradoresDoGitHub();
if (github) for (const l of github) if (!lista.includes(l)) {
  if (corrigir) { lista.push(l); avisos.push(`${l}: acrescentado a ${LISTA}`); }
  else erros.push(`${l}: colaborador no GitHub fora de ${LISTA} (rode o modo --corrigir)`);
}
for (const l of lista) if (!comPasta.has(l)) avisos.push(`${l}: ainda não criou pasta em colaboradores/<plataforma>/<placa>/${l}/`);

if (corrigir) writeFileSync(LISTA, JSON.stringify([...new Set(lista)].sort(), null, 2) + '\n');

const linhas = [
  `colaboradores: ${lista.length} (${[...comPasta].length} com pasta)`,
  ...erros.map((e) => `ERRO  ${e}`),
  ...avisos.map((a) => `aviso ${a}`),
];
console.log(linhas.join('\n'));
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, '### Colaboradores\n\n' + linhas.map((l) => `- ${l}`).join('\n') + '\n');
if (erros.length) process.exit(1);
