import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://seanre.id',
  build: { format: 'file' },
  devToolbar: { enabled: false },
});
