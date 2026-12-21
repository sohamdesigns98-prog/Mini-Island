import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  publicDir: false,
  server: { host: '127.0.0.1' },
  build: {
    target: 'es2022',
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'three-core', test: /three[/]build[/]three\.core/ },
            { name: 'three-renderer', test: /three[/]build[/]three\.module/ },
          ],
        },
      },
    },
  },
});
