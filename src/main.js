// No build do Vite, as seções já vêm dentro do HTML (ver vite.config.js) e nada acontece aqui.
// Se o GitHub Pages servir os arquivos crus do repositório (opção "Deploy from a branch"),
// a página chega vazia: então as seções são buscadas e montadas aqui, na ordem de ordem.json.
const app = document.getElementById('app');

async function montar() {
  const base = new URL('./src/sections/', document.baseURI);
  const ordem = await (await fetch(new URL('ordem.json', base))).json();
  const partes = await Promise.all(ordem.map(async (arquivo) => {
    const r = await fetch(new URL(arquivo, base));
    if (!r.ok) throw new Error(`${arquivo}: HTTP ${r.status}`);
    return r.text();
  }));
  app.innerHTML = partes.join('\n');
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

if (app && !app.querySelector('h1')) {
  app.innerHTML = '<div class="col"><p>Carregando o relatório…</p></div>';
  montar().catch((e) => {
    app.innerHTML = `<div class="col"><p>Não deu para carregar o relatório (${e.message}). Recarregue a página.</p></div>`;
  });
}
