import { defineConfig } from 'vite';
export default defineConfig({
  base: './',
  build: {
    // Three.js in its own chunk: it stays cached (immutable /assets) across
    // game-code deploys, so repeat phone visits download only the game.
    rollupOptions: { output: { manualChunks: { three: ['three'] } } },
    chunkSizeWarningLimit: 900,
  },
});
