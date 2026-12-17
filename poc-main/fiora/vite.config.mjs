import { fileURLToPath } from 'node:url';
export default {
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  esbuild: { jsx: 'automatic' },
  build: { rollupOptions: { input: ['index.html', 'blocks.html', 'chat.html', 'components.html', 'campaign.html'] } },
};
