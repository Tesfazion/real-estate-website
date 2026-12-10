import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { rateLimit } from 'express-rate-limit'
import { readStore, updateStore } from './store.js'
import { hashPassword, requireAuth, signToken, verifyPassword } from './auth.js'
import { alertSchema, leadSchema, viewingSchema } from './validation.js'

const backendFolder = path.dirname(fileURLToPath(import.meta.url))
const frontendData = path.join(backendFolder, '../../src/data')
const readJson = (name) => JSON.parse(readFileSync(path.join(frontendData, name), 'utf8'))
const properties = readJson('properties.json')
const destinations = readJson('destinations.json')
const agents = readJson('agents.json')

export const app = express()
app.disable('x-powered-by')
app.use(helmet())
const allowedOrigins = (process.env.FRONTEND_ORIGINS || process.env.FRONTEND_ORIGIN || 'http://127.0.0.1:5173,http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)
app.use(cors({
  origin: (origin, callback) => callback(null, !origin || allowedOrigins.includes(origin)),
  credentials: true,
}))
app.use(express.json({ limit: '100kb' }))
app.use(morgan(process.env.NODE_ENV === 'test' ? 'tiny' : 'dev'))
app.use('/api/v1', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
}))
app.use('/api/v1/auth', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
}))

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in production')
}

function validation(res, result) {
  if (!result.success) return res.status(400).json({ error: 'Invalid request', issues: result.error.issues })
  return null
}

app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'meridian-api', timestamp: new Date().toISOString() }))
app.get('/api/v1/properties', (req, res) => {
  const { city, country, status, type, min, max, beds, baths, size, feature, sort, page = 1, limit = 9 } = req.query
  let items = [...properties]
  const text = (value) => String(value || '').toLowerCase()
  if (city) items = items.filter((item) => text(item.location.city) === text(city))
  if (country) items = items.filter((item) => text(item.location.country) === text(country))
  if (status) items = items.filter((item) => text(item.status) === text(status))
  if (type) items = items.filter((item) => text(item.type) === text(type))
  if (min) items = items.filter((item) => item.basePriceUsd >= Number(min))
  if (max) items = items.filter((item) => item.basePriceUsd <= Number(max))
  if (beds) items = items.filter((item) => item.bedrooms >= Number(beds))
  if (baths) items = items.filter((item) => item.bathrooms >= Number(baths))
  if (size) items = items.filter((item) => item.area >= Number(size))
  if (feature) items = items.filter((item) => item.features.some((entry) => text(entry).includes(text(feature))))
  if (sort === 'price-low') items.sort((a, b) => a.basePriceUsd - b.basePriceUsd)
  if (sort === 'price-high') items.sort((a, b) => b.basePriceUsd - a.basePriceUsd)
  if (sort === 'size') items.sort((a, b) => b.area - a.area)
  const pageNumber = Math.max(1, Number(page))
  const pageSize = Math.min(50, Math.max(1, Number(limit)))
  const start = (pageNumber - 1) * pageSize
  res.json({ items: items.slice(start, start + pageSize), total: items.length, page: pageNumber, pageSize })
})
app.get('/api/v1/properties/:id', (req, res) => {
  const property = properties.find((item) => item.id === req.params.id)
  return property ? res.json(property) : res.status(404).json({ error: 'Property not found' })
})
app.get('/api/v1/destinations', (_req, res) => res.json(destinations))
app.get('/api/v1/agents', (_req, res) => res.json(agents))

app.post('/api/v1/leads', async (req, res) => {
  const result = leadSchema.safeParse(req.body)
  if (validation(res, result)) return
  if (!req.body.consent) return res.status(400).json({ error: 'Consent is required' })
  const lead = { id: randomUUID(), ...result.data, status: 'new', createdAt: new Date().toISOString() }
  await updateStore((store) => store.leads.push(lead))
  res.status(201).json({ id: lead.id, status: lead.status })
})
app.post('/api/v1/viewings', async (req, res) => {
  const result = viewingSchema.safeParse(req.body)
  if (validation(res, result)) return
  const viewing = { id: randomUUID(), ...result.data, status: 'requested', createdAt: new Date().toISOString() }
  await updateStore((store) => store.viewings.push(viewing))
  res.status(201).json({ id: viewing.id, status: viewing.status })
})
app.post('/api/v1/alerts', async (req, res) => {
  const result = alertSchema.safeParse(req.body)
  if (validation(res, result)) return
  if (!req.body.consent) return res.status(400).json({ error: 'Consent is required' })
  const alert = { id: randomUUID(), ...result.data, status: 'active', createdAt: new Date().toISOString() }
  await updateStore((store) => store.alerts.push(alert))
  res.status(201).json({ id: alert.id, status: alert.status })
})
app.post('/api/v1/analytics/events', async (req, res) => {
  const name = String(req.body?.name || '').trim().slice(0, 100)
  if (!name) return res.status(400).json({ error: 'Event name is required' })
  const properties = req.body.properties && typeof req.body.properties === 'object' && !Array.isArray(req.body.properties)
    ? req.body.properties
    : {}
  await updateStore((store) => store.analytics.push({ id: randomUUID(), name, properties, createdAt: new Date().toISOString() }))
  res.status(202).json({ accepted: true })
})

app.post('/api/v1/auth/register', async (req, res) => {
  const { name, email, password } = req.body || {}
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email)) || String(password).length < 10) {
    return res.status(400).json({ error: 'Valid name, email and 10-character password are required' })
  }
  const normalizedEmail = String(email).trim().toLowerCase()
  const passwordHash = await hashPassword(String(password))
  const user = { id: randomUUID(), name: String(name).trim(), email: normalizedEmail, passwordHash, role: 'buyer', createdAt: new Date().toISOString() }
  const created = await updateStore((store) => {
    if (store.users.some((entry) => entry.email === normalizedEmail)) return false
    store.users.push(user)
    return true
  })
  if (!created) return res.status(409).json({ error: 'Email is already registered' })
  res.status(201).json({ token: signToken(user), user: { id: user.id, name: user.name, email: user.email, role: user.role } })
})
app.post('/api/v1/auth/login', async (req, res) => {
  const store = await readStore()
  const user = store.users.find((entry) => entry.email === String(req.body?.email || '').toLowerCase())
  if (!user || !(await verifyPassword(String(req.body?.password || ''), user.passwordHash))) return res.status(401).json({ error: 'Invalid credentials' })
  res.json({ token: signToken(user), user: { id: user.id, name: user.name, email: user.email, role: user.role } })
})

app.put('/api/v1/users/:id/favorites', requireAuth, async (req, res) => {
  if (req.params.id !== req.user.sub) return res.status(403).json({ error: 'Forbidden' })
  const ids = Array.isArray(req.body?.propertyIds) ? [...new Set(req.body.propertyIds)].filter((id) => properties.some((item) => item.id === id)).slice(0, 100) : []
  await updateStore((store) => { store.favorites[req.params.id] = ids })
  res.json({ propertyIds: ids })
})

app.get('/api/v1/admin/leads', requireAuth, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' })
  const store = await readStore()
  res.json(store.leads)
})
app.get('/api/v1/admin/viewings', requireAuth, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' })
  const store = await readStore()
  res.json(store.viewings)
})
app.patch('/api/v1/admin/leads/:id', requireAuth, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' })
  const allowedStatuses = ['new', 'contacted', 'qualified', 'closed', 'spam']
  if (!allowedStatuses.includes(req.body?.status)) return res.status(400).json({ error: 'Unsupported lead status' })
  const updated = await updateStore((store) => {
    const lead = store.leads.find((item) => item.id === req.params.id)
    if (!lead) return false
    lead.status = req.body.status
    lead.updatedAt = new Date().toISOString()
    return true
  })
  return updated ? res.json({ id: req.params.id, status: req.body.status }) : res.status(404).json({ error: 'Lead not found' })
})

app.use((_req, res) => res.status(404).json({ error: 'Route not found' }))
app.use((error, _req, res, _next) => {
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Malformed JSON' })
  }
  console.error(error)
  return res.status(500).json({ error: 'Unexpected server error' })
})

if (process.env.NODE_ENV !== 'test') {
  const port = Number(process.env.PORT || 4000)
  app.listen(port, () => console.log(`Meridian API listening on http://127.0.0.1:${port}`))
}
