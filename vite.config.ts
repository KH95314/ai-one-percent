import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // Relative asset paths, so the build works at a sub-path such as GitHub Pages (/ai-percentile/).
  base: './',
  plugins: [react(), tailwindcss()],
})
