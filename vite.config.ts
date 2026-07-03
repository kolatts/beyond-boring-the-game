import { defineConfig } from 'vite';

// base is the repo name so the build works on GitHub Pages project sites.
export default defineConfig({
  base: '/beyond-boring-the-game/',
  build: { target: 'es2022' },
});
