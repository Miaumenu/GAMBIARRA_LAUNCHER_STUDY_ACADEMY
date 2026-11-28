// Aprova e junta um PR quando o autor é colaborador e só mexeu na própria pasta.
// Roda no workflow colaboradores-auto-aprovar.yml (pull_request_target).
// Não executa nada do PR: só lê a lista de arquivos pela API.
// Teste local: node scripts/auto-aprovar.mjs --teste
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const PLATAFORMAS = ['amd', 'nvidia', 'intel', 'mac'];
// Arquivo .md de contribuição: AAAA-MM-DD_HHMM_nome-curto.md (README.md é livre).
export const NOME_MD = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])_([01]\d|2[0-3])[0-5]\d_[a-z0-9]+(-[a-z0-9]+)*\.md$/;
export const nomeMdValido = (base) => base === 'README.md' || (NOME_MD.test(base) && base.split('_')[2].length - 3 >= 3 && base.split('_')[2].length - 3 <= 40);

export function decidir(autor, arquivos, lista) {
  const login = autor.toLowerCase();
  if (!lista.map((l) => l.toLowerCase()).includes(login)) {
    return { ok: false, motivo: `${autor} não está em colaboradores/colaboradores.json` };
  }
  if (arquivos.length === 0) return { ok: false, motivo: 'PR sem arquivos' };
  const prefixo = `colaboradores/{amd,nvidia,intel,mac}/${login}/`;
  const permitidos = PLATAFORMAS.map((p) => `colaboradores/${p}/${login}/`);
  const fora = [];
  for (const f of arquivos) {
    for (const caminho of [f.filename, f.previous_filename].filter(Boolean)) {
      const normal = caminho.toLowerCase();
      const dentro = permitidos.some((p) => normal.startsWith(p) && normal.length > p.length);
      if (!dentro || normal.split('/').includes('..') || normal.includes('\\')) fora.push(caminho);
    }
  }
  if (fora.length) return { ok: false, motivo: `arquivos fora de ${prefixo}: ${fora.join(', ')}` };
  const malNomeados = arquivos
    .filter((f) => f.status !== 'removed' && f.filename.toLowerCase().endsWith('.md'))
    .map((f) => f.filename)
    .filter((c) => !nomeMdValido(c.split('/').pop()));
  if (malNomeados.length) return { ok: false, motivo: `.md fora do padrão AAAA-MM-DD_HHMM_nome-curto.md: ${malNomeados.join(', ')}` };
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

  try {
    await api(`/repos/${repo}/pulls/${numero}/reviews`, {
      method: 'POST',
      body: JSON.stringify({ event: 'APPROVE', body: `Aprovado automaticamente: ${d.motivo}.` }),
    });
  } catch (e) {
    // Sem "Allow GitHub Actions to create and approve pull requests" ligado, o GitHub recusa
    // a aprovação; a junção continua valendo, porque a regra da pasta já foi conferida.
    console.log(`aviso: não deu para registrar a aprovação (${e.message.slice(0, 160)}); juntando mesmo assim.`);
  }
  await api(`/repos/${repo}/pulls/${numero}/merge`, {
    method: 'PUT',
    body: JSON.stringify({ merge_method: 'squash' }),
  });
  console.log('aprovado e juntado.');
}

function teste() {
  const lista = ['juliemantrov', 'devgamegta2026-sudo'];
  const casos = [
    ['juliemantrov', [{ filename: 'colaboradores/nvidia/juliemantrov/2026-11-28_1830_notas-ram.md' }], true],
    ['JulieMantrov', [{ filename: 'colaboradores/nvidia/juliemantrov/a/b.png' }], true],
    ['juliemantrov', [{ filename: 'colaboradores/amd/juliemantrov/README.md' }, { filename: 'colaboradores/mac/juliemantrov/2026-11-29_0915_teste-mac.md' }], true],
    ['devgamegta2026-sudo', [{ filename: 'colaboradores/intel/devgamegta2026-sudo/README.md' }], true],
    ['juliemantrov', [{ filename: 'colaboradores/nvidia/juliemantrov/x.md' }, { filename: 'src/sections/01-introducao.html' }], false],
    ['juliemantrov', [{ filename: 'colaboradores/nvidia/devgamegta2026-sudo/x.md' }], false],
    ['juliemantrov', [{ filename: 'colaboradores/juliemantrov/x.md' }], false],
    ['juliemantrov', [{ filename: 'colaboradores/outra/juliemantrov/x.md' }], false],
    ['juliemantrov', [{ filename: 'colaboradores/nvidia/juliemantrov' }], false],
    ['juliemantrov', [{ filename: 'colaboradores/nvidia/juliemantrov/x.md', previous_filename: 'README.md' }], false],
    ['juliemantrov', [{ filename: 'colaboradores/nvidia/juliemantrov/../../../vite.config.js' }], false],
    ['estranho', [{ filename: 'colaboradores/nvidia/estranho/x.md' }], false],
    ['juliemantrov', [{ filename: '.github/workflows/pages.yml' }], false],
    ['juliemantrov', [{ filename: 'colaboradores/colaboradores.json' }], false],
    ['juliemantrov', [{ filename: 'colaboradores/nvidia/juliemantrov/2026-11-28_1830_fsr3-frame-gen.md' }, { filename: 'colaboradores/nvidia/juliemantrov/2026-11-28_1830_fsr3-frame-gen.png' }], true],
    ['juliemantrov', [{ filename: 'colaboradores/nvidia/juliemantrov/teste-frame-gen.md' }], false],
    ['juliemantrov', [{ filename: 'colaboradores/nvidia/juliemantrov/2026-11-28_1830_Frame_Gen.md' }], false],
    ['juliemantrov', [{ filename: 'colaboradores/nvidia/juliemantrov/2026-13-28_1830_frame-gen.md' }], false],
    ['juliemantrov', [{ filename: 'colaboradores/nvidia/juliemantrov/2026-11-28_1830_ab.md' }], false],
    ['juliemantrov', [{ filename: 'colaboradores/nvidia/juliemantrov/notas-antigas.md', status: 'removed' }], true],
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

// Só roda quando chamado direto (o verificar-colaboradores.mjs importa as regras de nome daqui).
const chamadoDireto = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (chamadoDireto) {
  if (process.argv.includes('--teste')) teste();
  else principal().catch((e) => { console.error(e.message); process.exit(1); });
}
