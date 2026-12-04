import { readFile } from 'node:fs/promises'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import adonisjs from '@adonisjs/vite/client'
import tailwindcss from '@tailwindcss/vite'

const maplibreWorkerPath = '/node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs'

/**
 * En dev, Vite réécrit l'import dynamique du worker MapLibre et y injecte `/@vite/client`,
 * qui lit `document` à chaque coupure du HMR : on sert donc le worker sans transformation.
 */
function serveRawMaplibreWorker(): Plugin {
  return {
    name: 'vizeau:serve-raw-maplibre-worker',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const [path, query] = req.url?.split('?') ?? []
        if (path !== maplibreWorkerPath || !query?.includes('worker_file')) {
          return next()
        }

        try {
          const code = await readFile(`${server.config.root}${maplibreWorkerPath}`)
          res.setHeader('Content-Type', 'text/javascript')
          res.end(code)
        } catch {
          next()
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [
    react(),
    adonisjs({
      entryPoints: [
        'inertia/app.tsx',
        'inertia/pages/errors/server_error.tsx',
        'inertia/pages/errors/not_found.tsx',
      ],
      serverEntryPoints: ['inertia/ssr.tsx'],
      reload: ['resources/views/**/*.edge'],
    }),
    tailwindcss(),
    serveRawMaplibreWorker(),
  ],
  /**
   * Define aliases for importing modules from
   * your frontend code
   */
  resolve: {
    alias: {
      '~/': `${import.meta.dirname}/inertia/`,
      '@generated': `${import.meta.dirname}/.adonisjs/client/`,
    },
  },
  ssr: {
    noExternal: ['@codegouvfr/react-dsfr', 'maplibre-gl'],
  },
})
