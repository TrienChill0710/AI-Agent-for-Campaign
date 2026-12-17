import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const root = resolve('poc-main/fiora');
const output = resolve('.collab/previews/campaign-fiora/single');
const fromApp = createRequire(resolve(root, 'package.json'));
const { build } = await import(pathToFileURL(fromApp.resolve('vite')));

process.chdir(root);
await build({
  root,
  configFile: false,
  resolve: { alias: { "@": resolve(root, "src") } },
  base: './',
  publicDir: false,
  build: {
    outDir: output,
    emptyOutDir: true,
    assetsInlineLimit: () => true,
    cssCodeSplit: false,
    rollupOptions: { input: resolve(root, 'campaign.html'), output: { codeSplitting: false } },
  },
});

const html = await readFile(resolve(output, 'campaign.html'), 'utf8');
const script = html.match(/<script\b[^>]*src="([^"]+)"[^>]*><\/script>/u);
const stylesheet = html.match(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/u);
if (!script || !stylesheet) throw new Error('Expected a JavaScript bundle and a stylesheet');
const js = await readFile(resolve(output, script[1]), 'utf8');
const css = await readFile(resolve(output, stylesheet[1]), 'utf8');

const portable = html
  .replace(script[0], () => `<script type="module">${js.replaceAll('</script', '<\\/script')}</script>`)
  .replace(stylesheet[0], () => `<style>${css}</style>`);
await writeFile(resolve(output, 'Campaign Settings - Fiora.html'), portable);
