// Puts everything into one file, index.html: the game, three.js, the art and
// the sounds. It runs from a double click, with no server and no network.
import { build } from 'esbuild';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const TYPES = { '.webp': 'image/webp', '.wav': 'audio/wav', '.ttf': 'font/ttf' };
const uri = (f) => `data:${TYPES[path.extname(f)]};base64,${readFileSync(path.join(root, 'assets', f)).toString('base64')}`;
const files = readdirSync(path.join(root, 'assets'));
const list = (ext, skip = []) => Object.fromEntries(files.filter((f) => f.endsWith(ext) && !skip.includes(f)).map((f) => [f.slice(0, -ext.length), uri(f)]));

const result = await build({
  entryPoints: [path.join(root, 'src/main.js')], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false, legalComments: 'inline',
  plugins: [{
    name: 'assets',
    setup(b) {
      b.onResolve({ filter: /^assets$/ }, () => ({ path: 'assets', namespace: 'assets' }));
      b.onLoad({ filter: /.*/, namespace: 'assets' }, () => ({
        contents: `export const IMAGES = ${JSON.stringify(list('.webp', ['void.webp', 'button.webp']))}; export const SOUNDS = ${JSON.stringify(list('.wav'))}; export const LICENSE = ${JSON.stringify(readFileSync(path.join(root, 'node_modules/three/LICENSE'), 'utf8'))};`,
      }));
    },
  }],
});
const css = readFileSync(path.join(root, 'src/style.css'), 'utf8').replace(/asset:([\w.]+)/g, (_, f) => uri(f));
const js = result.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const html = readFileSync(path.join(root, 'src/index.html'), 'utf8').replace('/*STYLE*/', () => css).replace('/*SCRIPT*/', () => js);
writeFileSync(path.join(root, 'index.html'), html);
console.log(`index.html ${(html.length / 1e6).toFixed(2)} MB`);
