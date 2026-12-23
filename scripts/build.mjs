import { build } from 'esbuild';
import { copyFile } from 'node:fs/promises';
const base = { bundle: true, charset: 'utf8', target: 'es2020' };
const main = 'src/deep-alert.js', web = 'src/global.js';
await build({ ...base, entryPoints: [main], format: 'esm', outfile: 'dist/index.mjs' });
await build({ ...base, entryPoints: [main], format: 'cjs', outfile: 'dist/index.cjs',
  footer: { js: 'module.exports = module.exports.default; module.exports.default = module.exports;' } });
await build({ ...base, entryPoints: [web], format: 'iife', outfile: 'dist/deep-alert.js' });
await build({ ...base, entryPoints: [web], format: 'iife', minify: true, outfile: 'dist/deep-alert.min.js' });
await copyFile('types/index.d.cts', 'dist/index.d.cts');
await copyFile('types/index.d.mts', 'dist/index.d.mts');
await copyFile('dist/deep-alert.js', 'docs/deep-alert.js');
