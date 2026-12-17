import { defaultPlugins, defineConfig } from '@hey-api/openapi-ts';
import { config } from 'dotenv';

config();

const openApiSpecUrl = process.env.OPENAPI_SPEC_URL || '';

export default defineConfig({
  input: openApiSpecUrl,
  output: {
    path: './src/lib/api',
  },
  plugins: [
    ...defaultPlugins,
    '@hey-api/schemas',
    {
      dates: false,
      name: '@hey-api/transformers',
    },
    {
      enums: 'javascript',
      name: '@hey-api/typescript',
    },
    {
      asClass: true,
      name: '@hey-api/sdk',
    },
    {
      name: '@hey-api/client-fetch',
      runtimeConfigPath: '../client.config',
    },
    '@tanstack/react-query',
  ],
});
