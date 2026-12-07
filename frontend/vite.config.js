import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import tailwindcss from "@tailwindcss/vite";

// Use "vitest/config" so the `test` block is recognized. Build output is
// unchanged; Vitest reads the same Vite plugins and aliases.
// No COOP/COEP headers: Vite sends none by default, which lets Firebase's
// Google signInWithPopup poll window.closed without being blocked.
// (Do NOT set "same-origin" here — that is what caused the
// "Cross-Origin-Opener-Policy policy would block the window.closed call" warning.)
export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.js",
    clearMocks: true,
    restoreMocks: true,
  },
});
