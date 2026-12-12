import { gameEntry } from './src/features/work-games/build-entry.js';
import { portfolioJournal } from './portfolio/build-journal.js';
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [gameEntry(), portfolioJournal()],
  base: "/",
  build: {
    outDir: "dist",
    emptyOutDir: true
  }
});
