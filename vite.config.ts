import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { sakuraIcons } from './iconPlugin.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), sakuraIcons()],
})
