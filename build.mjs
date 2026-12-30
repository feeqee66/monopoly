import { build } from 'esbuild'; import { cpSync, mkdirSync, copyFileSync } from 'node:fs';
await build({ entryPoints: ['src/client/main.js'], bundle: true, minify: true, format: 'esm', outfile: 'public/game.js', target: 'es2021' });
mkdirSync('public/fonts', { recursive: true }); for (const f of ['index.html', 'style.css']) copyFileSync('src/client/' + f, 'public/' + f);
for (const [p, w] of [['grenze', 600], ['alegreya-sans', 400], ['alegreya-sans', 700]]) cpSync(`node_modules/@fontsource/${p}/files/${p}-latin-${w}-normal.woff2`, `public/fonts/${p}-latin-${w}-normal.woff2`);
console.log('built');
