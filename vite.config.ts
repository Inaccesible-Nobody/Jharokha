import { mkdir, writeFile } from 'node:fs/promises'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { memoryStore, respond } from './server/rooms.js'

/** Serves /api/room in development with rooms held in memory. */
function localRooms(): Plugin {
  const store = memoryStore()
  return {
    name: 'local-rooms',
    configureServer(server) {
      server.middlewares.use('/api/room', async (req, res) => {
        const chunks: Buffer[] = []
        for await (const c of req) chunks.push(c as Buffer)
        const out = await respond(new Request('http://local/api/room', { method: 'POST', body: Buffer.concat(chunks).toString() }), store)
        res.statusCode = out.status
        res.setHeader('content-type', 'application/json')
        res.end(await out.text())
      })
    },
  }
}
/** Lets the painter in src/art/render.ts save its images during development. */
function artSaver(): Plugin {
  return {
    name: 'art-saver',
    configureServer(server) {
      server.middlewares.use('/__art', async (req, res) => {
        const name = new URL(req.url ?? '', 'http://local').searchParams.get('name') ?? ''
        if (req.method !== 'POST' || !/^[a-z0-9-]+$/.test(name)) { res.statusCode = 400; res.end(); return }
        const chunks: Buffer[] = []
        for await (const c of req) chunks.push(c as Buffer)
        await mkdir('public/art', { recursive: true })
        await writeFile(`public/art/${name}.webp`, Buffer.concat(chunks))
        res.end('ok')
      })
    },
  }
}
export default defineConfig({ plugins: [react(), localRooms(), artSaver()], build: { target: 'es2022' } })
