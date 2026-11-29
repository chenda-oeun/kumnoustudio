import vue from '@vitejs/plugin-vue'
import { createHash } from 'node:crypto'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    vue(),
    {
      name: 'studio-offline',
      apply: 'build',
      generateBundle(_options, bundle) {
        const assets = ['./', './index.html', './favicon.svg', ...Object.keys(bundle).filter(name => !name.endsWith('.map')).map(name => './' + name)]
        const version = createHash('sha256').update(assets.join('|')).digest('hex').slice(0, 14)
        this.emitFile({
          type: 'asset',
          fileName: 'sw.js',
          source: `
const cacheName = ${JSON.stringify('bong-both-' + version)}
const app = new URL('./index.html', self.registration.scope).href
const urls = ${JSON.stringify(assets)}
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(urls)).then(() => self.skipWaiting()))
})
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => (key.startsWith('bong-both-') || key.startsWith('pitchcraft-')) && key !== cacheName).map(key => caches.delete(key)))).then(() => self.clients.claim()))
})
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope)) return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    if (event.request.mode === 'navigate') {
      return await cache.match(app, {ignoreVary: true}) || fetch(event.request)
    }
    return await cache.match(event.request.url, {ignoreVary: true}) || fetch(event.request)
  })())
})
`,
        })
      },
    },
  ],
})
