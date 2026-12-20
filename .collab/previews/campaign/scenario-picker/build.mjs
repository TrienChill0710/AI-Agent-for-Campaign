import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const app = new URL('../../../../poc-main/fiora/', import.meta.url);
const requireFromApp = createRequire(new URL('package.json', app));
const { build } = await import(pathToFileURL(requireFromApp.resolve('vite')));
const root = fileURLToPath(new URL('.', import.meta.url));

await build({
  configFile: false,
  root,
  base: './',
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('src', app)),
      react: requireFromApp.resolve('react'),
      'react-dom/client': requireFromApp.resolve('react-dom/client'),
    },
  },
  build: { outDir: 'dist', emptyOutDir: true },
});
