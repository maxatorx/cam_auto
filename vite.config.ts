import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { inventory } from './src/catalogue/inventory.ts'
import { mediaPaths } from './src/config/media.ts'
import { pageMetadata } from './src/routes/metadata.ts'
import { languageConfig, languages, localePath, paths, type PageId } from './src/routes/paths.ts'

function escapeHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

function htmlTag(tag: string, attributes: Record<string, string>) {
  const values = Object.entries(attributes).map(([key, value]) => `${key}="${escapeHtml(value)}"`)
  return `<${tag} data-page-meta ${values.join(' ')}>`
}

export default defineConfig(({ mode }) => {
  const { VITE_SITE_URL = '' } = loadEnv(mode, process.cwd(), 'VITE_')
  const base = mode === 'plesk' ? '/camauto/' : '/'
  let outDir: string

  return {
    base,
    build: { outDir: mode === 'plesk' ? 'dist-plesk' : 'dist' },
    define: {
      __PUBLISHED_SALES__: JSON.stringify(inventory.filter((entry) => {
        if (entry.publication !== 'published') return false
        if (!entry.photos.length || entry.photos.some(({ src, preview }) =>
          !existsSync(resolve('public', '.' + src)) || (preview && !existsSync(resolve('public', '.' + preview))))) {
          throw new Error('Photos manquantes pour ' + entry.slug)
        }
        return true
      })),
      __AVAILABLE_MEDIA__: JSON.stringify(
        Object.values(mediaPaths).filter((path) => existsSync(resolve('public', '.' + path))),
      ),
    },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'localized-html',
        apply: 'build',
        configResolved(config) {
          outDir = resolve(config.root, config.build.outDir)
        },
        async closeBundle() {
          const template = await readFile(resolve(outDir, 'index.html'), 'utf8')
          if (base !== '/') {
            const htaccess = resolve(outDir, '.htaccess')
            const rules = await readFile(htaccess, 'utf8')
            await writeFile(htaccess, rules.replace('ErrorDocument 404 /404.html', `ErrorDocument 404 ${base}404.html`))
          }
          for (const page of Object.keys(paths) as PageId[]) {
            for (const language of languages) {
              const route = localePath(page, language)
              const meta = pageMetadata(page, language, VITE_SITE_URL, undefined, { demo: mode === 'demo' })
              const head = [
                `<title>${escapeHtml(meta.title)}</title>`,
                ...meta.tags.map((attributes) => htmlTag('meta', attributes)),
                ...meta.links.map((attributes) => htmlTag('link', attributes)),
              ].join('\n    ')
              const html = template
                .replace(`lang="${languageConfig.fr.tag}"`, `lang="${languageConfig[language].tag}"`)
                .replace('<title>CAM AUTO</title>', () => head)
              if (paths[page][0].includes(':slug')) {
                await writeFile(resolve(outDir, 'assets', `${page}-${language}.html`), html)
                continue
              }
              const folder = resolve(outDir, '.' + route)
              await mkdir(folder, { recursive: true })
              await writeFile(resolve(folder, 'index.html'), html)
              if (page === 'notFound' && language === 'fr') {
                await writeFile(resolve(outDir, '404.html'), html)
              }
            }
          }
        },
      },
    ],
  }
})
