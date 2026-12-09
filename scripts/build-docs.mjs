// Builds the stand-alone demo page into docs/ (served by GitHub Pages).
// With --serve, also starts a local dev server that rebuilds on change.
import * as esbuild from 'esbuild';
import { cpSync } from 'node:fs';

const serve = process.argv.includes('--serve');

cpSync('src/index.html', 'docs/index.html');
cpSync('assets', 'docs', { recursive: true });

const options = {
  entryPoints: ['src/main.ts'],
  bundle: true,
  format: 'esm',
  target: 'es2020',
  sourcemap: true,
  minify: !serve,
  outfile: 'docs/main.js',
  logLevel: 'info',
};

if (serve) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
  const { hosts, port } = await ctx.serve({ servedir: 'docs', port: 8080 });
  console.log(`Serving docs/ at http://${hosts[0]}:${port}/`);
} else {
  await esbuild.build(options);
}
