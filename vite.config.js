import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages serves the project site at /<repo>/ — set base accordingly.
// Override with BASE_PATH for custom domains or local builds.
const base = process.env.BASE_PATH ?? "/feynman-method/";

export default defineConfig({
  plugins: [react()],
  root: "web",
  base,
  build: {
    outDir: "../dist",
    emptyOutDir: true,
  },
  server: { port: 5180 },
});
