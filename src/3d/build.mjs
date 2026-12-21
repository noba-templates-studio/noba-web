// Empaqueta las escenas 3D con Three.js en static/js/3d/ (solo hace falta al cambiar src/3d/).
// Uso: npm i --no-save esbuild three   y   node src/3d/build.mjs
import { build } from 'esbuild';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const three = process.env.THREE_DIR || path.resolve(here, '../../node_modules/three');
await build({
  entryPoints: { home: path.join(here, 'home-entry.js'), map: path.join(here, 'map-entry.js'), demo: path.join(here, 'demo-entry.js') },
  outdir: path.resolve(here, '../../static/js/3d'),
  bundle: true, splitting: true, format: 'esm', minify: true, target: 'es2020',
  chunkNames: 'chunks/[name]-[hash]', legalComments: 'linked',
  alias: { 'three/addons': path.join(three, 'examples/jsm'), three: path.join(three, 'build/three.module.js') },
  logLevel: 'info'
});
