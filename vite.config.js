import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import electron from 'vite-plugin-electron'
import fs from 'fs'

const pkg = JSON.parse(fs.readFileSync(new URL('./package.json', import.meta.url), 'utf-8'))

export default defineConfig(({ mode }) => {
  const isWeb = mode === 'web'

  return {
    plugins: [
      react(),
      !isWeb && electron([
        {
          entry: 'electron/main.js',
          vite: {
            build: {
              rollupOptions: {
                external: [
                  ...Object.keys(pkg.dependencies || {}),
                  'mongoose', // ensure mongoose is explicitly included
                ],
              },
            },
          },
        },
        {
          entry: 'electron/preload.js',
          onstart(options) {
            options.reload()
          },
        },
      ]),
    ].filter(Boolean),
  }
})

