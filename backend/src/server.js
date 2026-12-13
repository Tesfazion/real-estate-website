import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { rateLimit } from 'express-rate-limit'
import dotenv from 'dotenv'
import { readStore, updateStore } from './store.js'
import { hashPassword, requireAuth, signToken, verifyPassword } from './auth.js'
import { alertSchema, leadSchema, viewingSchema } from './validation.js'

const backendFolder = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(backendFolder, '../.env') })
const frontendData = path.join(backendFolder, '../../src/data')
const readJson = (name) => JSON.parse(readFileSync(path.join(frontendData, name), 'utf8'))
const properties = readJson('properties.json')
const destinations = readJson('destinations.json')
const agents = readJson('agents.json')
const supabaseAuthEnabled = () => process.env.SUPABASE_AUTH_MODE === 'supabase'

if (supabaseAuthEnabled() && (!process.env.SUPABASE_URL || !process.env.SUPABASE_PUBLISHABLE_KEY)) {
  throw new Error('SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY are required when SUPABASE_AUTH_MODE=supabase')
}

async function supabaseAuthRequest(endpoint, payload, accessToken) {
  const headers = {
    apikey: process.env.SUPABASE_PUBLISHABLE_KEY,
    'Content-Type': 'application/json',
  }
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`
  const response = await fetch(`${process.env.SUPABASE_URL.replace(/\/$/, '')}/auth/v1/${endpoint}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  })
  const result = await response.json().catch(() => null)
  if (!response.ok) {
    const error = new Error(result?.msg || result?.message || result?.error_description || 'Supabase authentication failed')
    error.status = response.status
    throw error
  }
  return result
}

function publicSupabaseUser(user) {
  if (!user) return null
  const adminIds = new Set((process.env.SUPABASE_ADMIN_USER_IDS || '').split(',').map((id) => id.trim()).filter(Boolean))
  const role = user.app_metadata?.role === 'admin' || adminIds.has(user.id) ? 'admin' : 'buyer'
  return {
    id: user.id,
    name: user.user_metadata?.full_name || user.user_metadata?.name || user.email || 'Meridian client',
    email: user.email || '',
    role,
    phone: user.phone || '',
  }
}

async function propertyCollection() {
  const store = await readStore()
  return Array.isArray(store.properties) && store.properties.length ? store.properties : properties
}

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
app.use((req, res, next) => {
  res.setHeader('X-Request-ID', randomUUID())
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  next()
})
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

if (process.env.NODE_ENV === 'production' && !supabaseAuthEnabled() && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in production')
}

function validation(res, result) {
  if (!result.success) return res.status(400).json({ error: 'Invalid request', issues: result.error.issues })
  return null
}

app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'meridian-api', timestamp: new Date().toISOString() }))
app.get('/api/ready', async (_req, res, next) => {
  try {
    await readStore()
    res.json({ status: 'ready', timestamp: new Date().toISOString() })
  } catch (error) {
    next(error)
  }
})
app.get('/api/v1/properties', async (req, res) => {
  const { city, country, status, type, min, max, beds, baths, size, feature, sort, page = 1, limit = 9 } = req.query
  let items = [...await propertyCollection()]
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
  const requestedPage = Number(page)
  const requestedLimit = Number(limit)
  const pageNumber = Number.isInteger(requestedPage) ? Math.max(1, requestedPage) : 1
  const pageSize = Number.isInteger(requestedLimit) ? Math.min(50, Math.max(1, requestedLimit)) : 9
  const start = (pageNumber - 1) * pageSize
  res.json({ items: items.slice(start, start + pageSize), total: items.length, page: pageNumber, pageSize })
})
app.get('/api/v1/properties/:id', async (req, res) => {
  const property = (await propertyCollection()).find((item) => item.id === req.params.id)
  return property ? res.json(property) : res.status(404).json({ error: 'Property not found' })
})
app.get('/api/v1/destinations', (_req, res) => res.json(destinations))
app.get('/api/v1/agents', async (_req, res) => {
  const store = await readStore()
  res.json(Array.isArray(store.agents) && store.agents.length ? store.agents : agents)
})

app.post('/api/v1/leads', async (req, res) => {
  const result = leadSchema.safeParse(req.body)
  if (validation(res, result)) return
  if (!req.body.consent) return res.status(400).json({ error: 'Consent is required' })
  if (req.body.propertyId && !(await propertyCollection()).some((item) => item.id === req.body.propertyId)) {
    return res.status(400).json({ error: 'Unknown property' })
  }
  const lead = { id: randomUUID(), ...result.data, status: 'new', createdAt: new Date().toISOString() }
  await updateStore((store) => store.leads.push(lead))
  res.status(201).json({ id: lead.id, status: lead.status })
})
app.post('/api/v1/viewings', async (req, res) => {
  const result = viewingSchema.safeParse(req.body)
  if (validation(res, result)) return
  if (!(await propertyCollection()).some((item) => item.id === result.data.propertyId)) {
    return res.status(400).json({ error: 'Unknown property' })
  }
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
  if (supabaseAuthEnabled()) {
    try {
      const result = await supabaseAuthRequest('signup', {
        email: normalizedEmail,
        password: String(password),
        data: { full_name: String(name).trim() },
      })
      if (!result.access_token || !result.user) {
        return res.status(202).json({
          requiresEmailConfirmation: true,
          message: 'Account created. Verify your email address using the link we sent before signing in.',
        })
      }
      return res.status(201).json({
        token: result.access_token,
        refreshToken: result.refresh_token,
        user: publicSupabaseUser(result.user),
      })
    } catch (error) {
      return res.status(error.status || 502).json({ error: error.message })
    }
  }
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
  if (supabaseAuthEnabled()) {
    try {
      const result = await supabaseAuthRequest('token?grant_type=password', {
        email: String(req.body?.email || '').trim().toLowerCase(),
        password: String(req.body?.password || ''),
      })
      return res.json({
        token: result.access_token,
        refreshToken: result.refresh_token,
        user: publicSupabaseUser(result.user),
      })
    } catch (error) {
      return res.status(error.status === 400 ? 401 : (error.status || 502)).json({ error: error.message })
    }
  }
  const store = await readStore()
  const user = store.users.find((entry) => entry.email === String(req.body?.email || '').toLowerCase())
  if (!user || !(await verifyPassword(String(req.body?.password || ''), user.passwordHash))) return res.status(401).json({ error: 'Invalid credentials' })
  res.json({ token: signToken(user), user: { id: user.id, name: user.name, email: user.email, role: user.role } })
})

app.post('/api/v1/auth/refresh', async (req, res) => {
  if (!supabaseAuthEnabled()) return res.status(404).json({ error: 'Refresh endpoint is not enabled' })
  const refreshToken = String(req.body?.refreshToken || '')
  if (!refreshToken) return res.status(400).json({ error: 'Refresh token is required' })
  try {
    const result = await supabaseAuthRequest('token?grant_type=refresh_token', { refresh_token: refreshToken })
    return res.json({
      token: result.access_token,
      refreshToken: result.refresh_token,
      user: publicSupabaseUser(result.user),
    })
  } catch (error) {
    return res.status(error.status === 400 ? 401 : (error.status || 502)).json({ error: error.message })
  }
})

app.post('/api/v1/auth/logout', async (req, res) => {
  if (!supabaseAuthEnabled()) return res.json({ signedOut: true })
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '')
  if (!token) return res.status(401).json({ error: 'Authentication required' })
  try {
    const response = await fetch(`${process.env.SUPABASE_URL.replace(/\/$/, '')}/auth/v1/logout`, {
      method: 'POST',
      headers: {
        apikey: process.env.SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${token}`,
      },
    })
    if (!response.ok) return res.status(response.status).json({ error: 'Supabase sign out failed' })
    return res.json({ signedOut: true })
  } catch (error) {
    return res.status(502).json({ error: error instanceof Error ? error.message : 'Supabase sign out failed' })
  }
})

app.get('/api/v1/auth/me', requireAuth, async (req, res) => {
  if (supabaseAuthEnabled()) {
    return res.json({
      id: req.user.sub,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      phone: '',
    })
  }
  const store = await readStore()
  const user = store.users.find((entry) => entry.id === req.user.sub)
  if (!user) return res.status(404).json({ error: 'Account not found' })
  res.json({ id: user.id, name: user.name, email: user.email, role: user.role, phone: user.phone || '' })
})

app.patch('/api/v1/users/:id', requireAuth, async (req, res) => {
  if (req.params.id !== req.user.sub) return res.status(403).json({ error: 'Forbidden' })
  const name = String(req.body?.name || '').trim()
  const email = String(req.body?.email || '').trim().toLowerCase()
  const phone = String(req.body?.phone || '').trim()
  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Valid name and email are required' })
  }
  if (supabaseAuthEnabled()) {
    try {
      const result = await fetch(`${process.env.SUPABASE_URL.replace(/\/$/, '')}/auth/v1/user`, {
        method: 'PUT',
        headers: {
          apikey: process.env.SUPABASE_PUBLISHABLE_KEY,
          Authorization: req.headers.authorization,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, phone, data: { full_name: name } }),
      })
      const payload = await result.json().catch(() => null)
      if (!result.ok) return res.status(result.status).json({ error: payload?.msg || payload?.message || 'Profile update failed' })
      return res.json(publicSupabaseUser(payload))
    } catch (error) {
      return res.status(502).json({ error: error instanceof Error ? error.message : 'Profile update failed' })
    }
  }
  const updated = await updateStore((store) => {
    if (store.users.some((entry) => entry.id !== req.params.id && entry.email === email)) return false
    const user = store.users.find((entry) => entry.id === req.params.id)
    if (!user) return false
    Object.assign(user, { name, email, phone, updatedAt: new Date().toISOString() })
    return true
  })
  if (!updated) return res.status(409).json({ error: 'Account conflict or account not found' })
  const store = await readStore()
  const user = store.users.find((entry) => entry.id === req.params.id)
  res.json({ id: user.id, name: user.name, email: user.email, role: user.role, phone: user.phone || '' })
})

app.post('/api/v1/auth/change-password', requireAuth, async (req, res) => {
  const currentPassword = String(req.body?.currentPassword || '')
  const newPassword = String(req.body?.newPassword || '')
  if (newPassword.length < 10) return res.status(400).json({ error: 'New password must contain at least 10 characters' })
  if (supabaseAuthEnabled()) {
    try {
      await supabaseAuthRequest('token?grant_type=password', {
        email: req.user.email,
        password: currentPassword,
      })
      const response = await fetch(`${process.env.SUPABASE_URL.replace(/\/$/, '')}/auth/v1/user`, {
        method: 'PUT',
        headers: {
          apikey: process.env.SUPABASE_PUBLISHABLE_KEY,
          Authorization: req.headers.authorization,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password: newPassword }),
      })
      const payload = await response.json().catch(() => null)
      if (!response.ok) return res.status(response.status).json({ error: payload?.msg || payload?.message || 'Password update failed' })
      return res.json({ changed: true })
    } catch (error) {
      return res.status(error.status === 400 ? 401 : (error.status || 502)).json({ error: error.message })
    }
  }
  const store = await readStore()
  const user = store.users.find((entry) => entry.id === req.user.sub)
  if (!user || !(await verifyPassword(currentPassword, user.passwordHash))) return res.status(401).json({ error: 'Current password is incorrect' })
  await updateStore(async (store) => {
    const account = store.users.find((entry) => entry.id === req.user.sub)
    account.passwordHash = await hashPassword(newPassword)
    account.passwordChangedAt = new Date().toISOString()
  })
  res.json({ changed: true })
})

app.get('/api/v1/users/:id/export', requireAuth, async (req, res) => {
  if (req.params.id !== req.user.sub) return res.status(403).json({ error: 'Forbidden' })
  const store = await readStore()
  if (supabaseAuthEnabled()) {
    const email = req.user.email
    res.setHeader('Content-Disposition', `attachment; filename="meridian-data-${req.params.id}.json"`)
    return res.json({
      exportedAt: new Date().toISOString(),
      profile: { id: req.user.sub, name: req.user.name, email, phone: '', role: req.user.role },
      favorites: store.favorites[req.params.id] || [],
      leads: store.leads.filter((entry) => entry.email === email),
      viewings: store.viewings.filter((entry) => entry.email === email),
      alerts: store.alerts.filter((entry) => entry.email === email),
    })
  }
  const user = store.users.find((entry) => entry.id === req.params.id)
  if (!user) return res.status(404).json({ error: 'Account not found' })
  const email = user.email
  res.setHeader('Content-Disposition', `attachment; filename="meridian-data-${req.params.id}.json"`)
  res.json({
    exportedAt: new Date().toISOString(),
    profile: { id: user.id, name: user.name, email: user.email, phone: user.phone || '', createdAt: user.createdAt },
    favorites: store.favorites[req.params.id] || [],
    leads: store.leads.filter((entry) => entry.email === email),
    viewings: store.viewings.filter((entry) => entry.email === email),
    alerts: store.alerts.filter((entry) => entry.email === email),
  })
})

app.delete('/api/v1/users/:id', requireAuth, async (req, res) => {
  if (req.params.id !== req.user.sub) return res.status(403).json({ error: 'Forbidden' })
  if (supabaseAuthEnabled()) {
    if (!process.env.SUPABASE_SECRET_KEY) {
      return res.status(503).json({ error: 'Account deletion needs the Supabase secret key to be configured on the server.' })
    }
    try {
      const response = await fetch(`${process.env.SUPABASE_URL.replace(/\/$/, '')}/auth/v1/admin/users/${encodeURIComponent(req.params.id)}`, {
        method: 'DELETE',
        headers: {
          apikey: process.env.SUPABASE_SECRET_KEY,
          Authorization: `Bearer ${process.env.SUPABASE_SECRET_KEY}`,
        },
      })
      if (!response.ok) {
        const payload = await response.json().catch(() => null)
        return res.status(response.status).json({ error: payload?.msg || payload?.message || 'Account deletion failed' })
      }
      return res.json({ deleted: true })
    } catch (error) {
      return res.status(502).json({ error: error instanceof Error ? error.message : 'Account deletion failed' })
    }
  }
  await updateStore((store) => {
    store.users = store.users.filter((entry) => entry.id !== req.params.id)
    delete store.favorites[req.params.id]
  })
  res.json({ deleted: true })
})

app.put('/api/v1/users/:id/favorites', requireAuth, async (req, res) => {
  if (req.params.id !== req.user.sub) return res.status(403).json({ error: 'Forbidden' })
  const collection = await propertyCollection()
  const ids = Array.isArray(req.body?.propertyIds) ? [...new Set(req.body.propertyIds)].filter((id) => collection.some((item) => item.id === id)).slice(0, 100) : []
  await updateStore((store) => { store.favorites[req.params.id] = ids })
  res.json({ propertyIds: ids })
})

app.get('/api/v1/users/:id/favorites', requireAuth, async (req, res) => {
  if (req.params.id !== req.user.sub) return res.status(403).json({ error: 'Forbidden' })
  const store = await readStore()
  const collection = await propertyCollection()
  res.json({ propertyIds: (store.favorites[req.params.id] || []).filter((id) => collection.some((item) => item.id === id)) })
})

app.get('/api/v1/admin/leads', requireAuth, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' })
  const store = await readStore()
  res.json(store.leads)
})

app.get('/api/v1/admin/overview', requireAuth, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' })
  const [store, collection] = await Promise.all([readStore(), propertyCollection()])
  res.json({
    properties: collection.length,
    leads: store.leads.length,
    viewings: store.viewings.length,
    alerts: store.alerts.length,
    activeLeads: store.leads.filter((item) => item.status !== 'closed' && item.status !== 'spam').length,
    confirmedViewings: store.viewings.filter((item) => item.status === 'confirmed').length,
    activeAlerts: store.alerts.filter((item) => item.status === 'active').length,
    events: store.analytics.length,
  })
})

app.get('/api/v1/admin/analytics', requireAuth, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' })
  const store = await readStore()
  res.json(store.analytics)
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

app.get('/api/v1/admin/viewings', requireAuth, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' })
  const store = await readStore()
  res.json(store.viewings)
})

app.patch('/api/v1/admin/viewings/:id', requireAuth, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' })
  const allowedStatuses = ['requested', 'confirmed', 'completed', 'cancelled']
  if (!allowedStatuses.includes(req.body?.status)) return res.status(400).json({ error: 'Unsupported viewing status' })
  const updated = await updateStore((store) => {
    const viewing = store.viewings.find((item) => item.id === req.params.id)
    if (!viewing) return false
    Object.assign(viewing, { status: req.body.status, updatedAt: new Date().toISOString() })
    return true
  })
  return updated ? res.json({ id: req.params.id, status: req.body.status }) : res.status(404).json({ error: 'Viewing not found' })
})

app.get('/api/v1/admin/alerts', requireAuth, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' })
  const store = await readStore()
  res.json(store.alerts)
})

app.patch('/api/v1/admin/alerts/:id', requireAuth, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' })
  const allowedStatuses = ['active', 'paused', 'closed']
  if (!allowedStatuses.includes(req.body?.status)) return res.status(400).json({ error: 'Unsupported alert status' })
  const updated = await updateStore((store) => {
    const alert = store.alerts.find((item) => item.id === req.params.id)
    if (!alert) return false
    Object.assign(alert, { status: req.body.status, updatedAt: new Date().toISOString() })
    return true
  })
  return updated ? res.json({ id: req.params.id, status: req.body.status }) : res.status(404).json({ error: 'Alert not found' })
})

app.get('/api/v1/admin/properties', requireAuth, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' })
  res.json(await propertyCollection())
})

app.get('/api/v1/admin/agents', requireAuth, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' })
  const store = await readStore()
  res.json(Array.isArray(store.agents) && store.agents.length ? store.agents : agents)
})

app.patch('/api/v1/admin/agents/:id', requireAuth, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' })
  const updated = await updateStore((store) => {
    if (!Array.isArray(store.agents) || !store.agents.length) store.agents = [...agents]
    const index = store.agents.findIndex((item) => item.id === req.params.id)
    if (index < 0) return false
    store.agents[index] = { ...store.agents[index], ...req.body, id: req.params.id }
    return true
  })
  if (!updated) return res.status(404).json({ error: 'Agent not found' })
  const store = await readStore()
  res.json(store.agents.find((item) => item.id === req.params.id))
})

app.get('/api/v1/client/overview', requireAuth, async (req, res) => {
  const store = await readStore()
  const userId = req.user.sub
  const email = req.user.email
  const collection = await propertyCollection()
  const favoriteIds = store.favorites[userId] || []
  res.json({
    favorites: favoriteIds.map((id) => collection.find((property) => property.id === id)).filter(Boolean),
    inquiries: store.leads.filter((item) => item.email.toLowerCase() === email.toLowerCase()),
    viewings: store.viewings.filter((item) => item.email.toLowerCase() === email.toLowerCase()),
    alerts: store.alerts.filter((item) => item.email.toLowerCase() === email.toLowerCase()),
  })
})

app.post('/api/v1/admin/properties', requireAuth, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' })
  if (!req.body?.title || !req.body?.location?.city) return res.status(400).json({ error: 'Property title and city are required' })
  const property = {
    ...req.body,
    id: req.body.id || randomUUID(),
    featured: Boolean(req.body.featured),
    verification: 'pending',
    createdAt: new Date().toISOString(),
  }
  await updateStore((store) => {
    if (!Array.isArray(store.properties) || !store.properties.length) store.properties = [...properties]
    if (store.properties.some((item) => item.id === property.id)) throw new Error('Property ID already exists')
    store.properties.unshift(property)
  })
  res.status(201).json(property)
})

app.patch('/api/v1/admin/properties/:id', requireAuth, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' })
  const updated = await updateStore((store) => {
    if (!Array.isArray(store.properties) || !store.properties.length) store.properties = [...properties]
    const index = store.properties.findIndex((item) => item.id === req.params.id)
    if (index < 0) return false
    store.properties[index] = { ...store.properties[index], ...req.body, id: req.params.id, updatedAt: new Date().toISOString() }
    return true
  })
  if (!updated) return res.status(404).json({ error: 'Property not found' })
  const collection = await propertyCollection()
  res.json(collection.find((item) => item.id === req.params.id))
})

app.delete('/api/v1/admin/properties/:id', requireAuth, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' })
  const removed = await updateStore((store) => {
    if (!Array.isArray(store.properties) || !store.properties.length) store.properties = [...properties]
    const before = store.properties.length
    store.properties = store.properties.filter((item) => item.id !== req.params.id)
    return store.properties.length !== before
  })
  return removed ? res.json({ deleted: true }) : res.status(404).json({ error: 'Property not found' })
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
