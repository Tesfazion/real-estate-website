import properties from '../src/data/properties.json' with { type: 'json' }
import { mkdir, writeFile } from 'node:fs/promises'

const baseUrl = (process.env.SITE_URL || 'https://meridian.example.com').replace(/\/$/, '')
const staticRoutes = [
  '',
  '/properties',
  '/destinations',
  '/services',
  '/about',
  '/contact',
  '/favorites',
  '/compare',
  '/privacy',
  '/terms',
]
const routes = [
  ...staticRoutes.map((route) => ({ loc: `${baseUrl}${route}`, changefreq: 'weekly', priority: route === '' ? '1.0' : '0.7' })),
  ...properties.map((property) => ({
    loc: `${baseUrl}/properties/${encodeURIComponent(property.id)}`,
    changefreq: 'daily',
    priority: '0.8',
  })),
]
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes.map((route) => `  <url><loc>${route.loc}</loc><changefreq>${route.changefreq}</changefreq><priority>${route.priority}</priority></url>`).join('\n')}
</urlset>
`

await mkdir('public', { recursive: true })
await writeFile('public/sitemap.xml', xml)
