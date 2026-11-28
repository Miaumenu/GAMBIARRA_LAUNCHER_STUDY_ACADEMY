import { defineConfig } from 'vite';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = dirname(fileURLToPath(import.meta.url));
const pastaSecoes = resolve(raiz, 'src/sections');

// Junta as seções (src/sections/NN-nome.html, em ordem de nome) no lugar de <!-- SECOES -->.
// O resultado é HTML estático: a página não depende de JavaScript para mostrar o texto.
function secoes() {
  return {
    name: 'secoes-do-relatorio',
    transformIndexHtml(html) {
      // A ordem vem de ordem.json, a mesma lista que o main.js usa quando o site é servido cru.
      const arquivos = JSON.parse(readFileSync(resolve(pastaSecoes, 'ordem.json'), 'utf-8'));
      const existentes = readdirSync(pastaSecoes).filter((f) => f.endsWith('.html')).sort();
      const fora = existentes.filter((f) => !arquivos.includes(f));
      const faltam = arquivos.filter((f) => !existentes.includes(f));
      if (fora.length || faltam.length) {
        throw new Error(`src/sections/ordem.json desatualizado. Fora da lista: ${fora.join(', ') || '—'}. Listados sem arquivo: ${faltam.join(', ') || '—'}.`);
      }
      const corpo = arquivos
        .map((f) => `<!-- ${f} -->\n` + readFileSync(resolve(pastaSecoes, f), 'utf-8'))
        .join('\n');
      return html.replace('<!-- SECOES -->', corpo);
    },
    configureServer(server) {
      server.watcher.add(pastaSecoes);
      server.watcher.on('change', (arquivo) => {
        if (arquivo.startsWith(pastaSecoes)) server.ws.send({ type: 'full-reload' });
      });
    },
  };
}

export default defineConfig({
  // Endereço do GitHub Pages: https://miaumenu.github.io/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/
  base: '/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/',
  plugins: [secoes()],
});
