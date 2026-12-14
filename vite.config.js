import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'

// Writes dist/sw.js: the service worker source with the list of built files
// (and a hash of their contents as the cache version) prepended.
function serviceWorker() {
  let outDir
  const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)])
  return {
    name: 'service-worker',
    apply: 'build',
    configResolved(config) { outDir = join(config.root, config.build.outDir) },
    closeBundle() {
      const hash = createHash('sha256')
      const files = walk(outDir)
        .map(f => relative(outDir, f).split('\\').join('/'))
        .filter(f => f !== 'sw.js')
        .sort()
      const source = readFileSync('src/sw.js', 'utf8')
      hash.update(source)
      for (const f of files) hash.update(f).update(readFileSync(join(outDir, f)))
      const header = `const VERSION = ${JSON.stringify(hash.digest('hex').slice(0, 12))}\n` +
        `const FILES = ${JSON.stringify(files)}\n`
      writeFileSync(join(outDir, 'sw.js'), header + source)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), serviceWorker()],
  base: '/oh-hell.scoring/',
})
