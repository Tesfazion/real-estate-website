import propertiesSeed from '../data/properties.json'
import agentsSeed from '../data/agents.json'

const STORE_KEY = 'meridian-platform-v1'
const SESSION_KEY = 'meridian-session-v1'
const API_TOKEN_KEY = 'meridian-api-token-v1'
const API_REFRESH_TOKEN_KEY = 'meridian-api-refresh-token-v1'
const API_URL = (import.meta.env?.VITE_API_URL || '').replace(/\/$/, '')
const USE_API = import.meta.env?.VITE_USE_API === 'true' && Boolean(API_URL)
let refreshRequest = null

async function refreshApiSession() {
  const refreshToken = localStorage.getItem(API_REFRESH_TOKEN_KEY)
  if (!refreshToken || refreshRequest) return refreshRequest
  refreshRequest = (async () => {
    const response = await fetch(`${API_URL}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
    const result = await response.json().catch(() => null)
    if (!response.ok || !result?.token) {
      localStorage.removeItem(API_TOKEN_KEY)
      localStorage.removeItem(API_REFRESH_TOKEN_KEY)
      localStorage.removeItem(SESSION_KEY)
      return false
    }
    localStorage.setItem(API_TOKEN_KEY, result.token)
    if (result.refreshToken) localStorage.setItem(API_REFRESH_TOKEN_KEY, result.refreshToken)
    else localStorage.removeItem(API_REFRESH_TOKEN_KEY)
    if (result.user) localStorage.setItem(SESSION_KEY, JSON.stringify(result.user))
    return true
  })()
  try {
    return await refreshRequest
  } finally {
    refreshRequest = null
  }
}

async function apiFetch(path, options = {}, allowRefresh = true) {
  const token = localStorage.getItem(API_TOKEN_KEY)
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) }
  if (token) headers.Authorization = `Bearer ${token}`
  let response
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers })
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error('Could not connect to the Meridian API. Make sure the backend is running and VITE_API_URL points to it.')
    }
    throw error
  }
  if (response.status === 401 && allowRefresh && await refreshApiSession()) {
    return apiFetch(path, options, false)
  }
  let payload = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }
  if (!response.ok) throw new Error(payload?.error || `Request failed (${response.status})`)
  return payload
}

const clone = (value) => JSON.parse(JSON.stringify(value))
const now = () => new Date().toISOString()
const delay = () => new Promise((resolve) => window.setTimeout(resolve, 180))

const passwordSalt = new TextEncoder().encode('meridian-browser-demo-v1')

async function hashPassword(password) {
  if (!globalThis.crypto?.subtle) throw new Error('Secure account storage is not supported by this browser.')
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(String(password)),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: passwordSalt, iterations: 100000, hash: 'SHA-256' },
    key,
    256,
  )
  return `pbkdf2-sha256$100000$${btoa(String.fromCharCode(...new Uint8Array(bits)))}`
}

async function verifyPassword(password, passwordHash) {
  if (!passwordHash) return false
  const [, , encoded] = String(passwordHash).split('$')
  if (!encoded) return false
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(String(password)),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: passwordSalt, iterations: 100000, hash: 'SHA-256' },
    key,
    256,
  )
  const candidate = btoa(String.fromCharCode(...new Uint8Array(bits)))
  return candidate === encoded
}

function readSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY))
  } catch {
    return null
  }
}

function requireSession(role) {
  const session = readSession()
  if (!session) throw new Error('Sign in to continue.')
  const store = readStore()
  const currentUser = store.users.find((item) => item.id === session.id)
  if (!currentUser || (role && currentUser.role !== role)) {
    throw new Error(role === 'admin' ? 'Administrator access is required.' : 'Sign in to continue.')
  }
  return currentUser
}

const seedStore = () => ({
  users: [
    {
      id: 'admin-demo',
      name: 'Meridian Administrator',
      email: 'admin@meridianestates.com',
      passwordHash: null,
      role: 'admin',
      phone: '+251983708869',
      createdAt: '2026-01-01T09:00:00.000Z',
    },
    {
      id: 'buyer-demo',
      name: 'Alex Morgan',
      email: 'buyer@meridianestates.com',
      passwordHash: null,
      role: 'buyer',
      phone: '+44 7700 900 123',
      createdAt: '2026-02-10T09:00:00.000Z',
    },
  ],
  properties: clone(propertiesSeed),
  agents: clone(agentsSeed),
  leads: [
    { id: 'lead-1001', firstName: 'Sofia', lastName: 'Martinez', email: 'sofia@example.com', interest: 'Buying a property', message: 'Looking for a private residence in Dubai.', status: 'new', source: 'Website', createdAt: '2026-12-11T09:12:00.000Z' },
    { id: 'lead-1002', firstName: 'Daniel', lastName: 'Kim', email: 'daniel@example.com', interest: 'Selling a property', message: 'I would like a valuation for a London apartment.', status: 'qualified', source: 'Website', createdAt: '2026-12-10T15:35:00.000Z' },
    { id: 'lead-1003', firstName: 'Layla', lastName: 'Hassan', email: 'layla@example.com', interest: 'Renting a property', message: 'Searching for a furnished home in Paris.', status: 'contacted', source: 'Property page', createdAt: '2026-12-10T11:18:00.000Z' },
    { id: 'lead-1004', firstName: 'Marcus', lastName: 'Evans', email: 'marcus@example.com', interest: 'Property management', message: 'Need a management proposal for two homes.', status: 'closed', source: 'Contact page', createdAt: '2026-12-09T08:44:00.000Z' },
    { id: 'lead-1005', firstName: 'Nadia', lastName: 'Bekele', email: 'nadia@example.com', interest: 'Buying a property', message: 'Interested in a residence near Addis Ababa.', status: 'new', source: 'Website', createdAt: '2026-12-08T14:21:00.000Z' },
  ],
  viewings: [
    { id: 'view-1001', name: 'Sofia Martinez', email: 'sofia@example.com', date: '2026-12-14', propertyId: 'MG-1001', message: 'Please arrange a private viewing.', status: 'requested', createdAt: '2026-12-11T10:02:00.000Z' },
    { id: 'view-1002', name: 'Daniel Kim', email: 'daniel@example.com', date: '2026-12-15', propertyId: 'MG-1003', message: 'Morning appointment preferred.', status: 'confirmed', createdAt: '2026-12-10T16:11:00.000Z' },
    { id: 'view-1003', name: 'Layla Hassan', email: 'layla@example.com', date: '2026-12-16', propertyId: 'MG-1005', message: 'Interested in the garden and parking.', status: 'completed', createdAt: '2026-12-09T12:33:00.000Z' },
    { id: 'view-1004', name: 'Marcus Evans', email: 'marcus@example.com', date: '2026-12-18', propertyId: 'MG-1002', message: 'Please include the floor plan.', status: 'requested', createdAt: '2026-12-08T09:46:00.000Z' },
  ],
  alerts: [
    { id: 'alert-1001', email: 'sofia@example.com', city: 'Dubai', propertyType: 'Villa', maxPrice: 5000000, status: 'active', createdAt: '2026-12-11T08:16:00.000Z' },
    { id: 'alert-1002', email: 'daniel@example.com', country: 'United Kingdom', propertyType: 'Apartment', status: 'active', createdAt: '2026-12-10T13:08:00.000Z' },
    { id: 'alert-1003', email: 'layla@example.com', city: 'Paris', minPrice: 1000000, status: 'paused', createdAt: '2026-12-09T17:40:00.000Z' },
  ],
  analytics: [
    { id: 'event-1', name: 'property_view', properties: { propertyId: 'MG-1001' }, createdAt: '2026-12-11T10:00:00.000Z' },
    { id: 'event-2', name: 'property_view', properties: { propertyId: 'MG-1003' }, createdAt: '2026-12-11T09:40:00.000Z' },
    { id: 'event-3', name: 'contact_submit', properties: { interest: 'Buying a property' }, createdAt: '2026-12-11T09:12:00.000Z' },
    { id: 'event-4', name: 'viewing_request', properties: { propertyId: 'MG-1001' }, createdAt: '2026-12-11T10:02:00.000Z' },
    { id: 'event-5', name: 'property_view', properties: { propertyId: 'MG-1005' }, createdAt: '2026-12-10T18:22:00.000Z' },
  ],
  favorites: { 'buyer-demo': ['MG-1001', 'MG-1003'] },
  comparisons: {},
})

function readStore() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORE_KEY))
    if (stored && Array.isArray(stored.properties) && Array.isArray(stored.users)) return stored
  } catch {
    // A malformed local demo store is replaced with the seeded store.
  }
  const seeded = seedStore()
  localStorage.setItem(STORE_KEY, JSON.stringify(seeded))
  return seeded
}

function writeStore(store) {
  localStorage.setItem(STORE_KEY, JSON.stringify(store))
  window.dispatchEvent(new CustomEvent('meridian-platform-change'))
}

function updateStore(update) {
  const store = readStore()
  const result = update(store)
  writeStore(store)
  return result
}

function publicUser(user) {
  if (!user) return null
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
  }
}

function setSession(user) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(publicUser(user)))
  return publicUser(user)
}

function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase()
}

function createId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

export const platformApi = {
  auth: {
    async login({ email, password }) {
      if (USE_API) {
        const result = await apiFetch('/api/v1/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        })
        localStorage.setItem(API_TOKEN_KEY, result.token)
        if (result.refreshToken) localStorage.setItem(API_REFRESH_TOKEN_KEY, result.refreshToken)
        else localStorage.removeItem(API_REFRESH_TOKEN_KEY)
        localStorage.setItem(SESSION_KEY, JSON.stringify(result.user))
        return result.user
      }
      await delay()
      const store = readStore()
      const user = store.users.find((item) => normalizeEmail(item.email) === normalizeEmail(email))
      if (!user) throw new Error('The email or password is incorrect.')
      let valid = await verifyPassword(password, user.passwordHash)
      if (!valid && typeof user.password === 'string') valid = user.password === password
      const demoPassword = (user.id === 'admin-demo' || user.id === 'buyer-demo') && password === 'Meridian2026!'
      if (!user.passwordHash && !demoPassword) valid = false
      if (!valid && demoPassword) valid = true
      if (!valid) throw new Error('The email or password is incorrect.')
      if (!user.passwordHash || user.password) {
        user.passwordHash = await hashPassword(password)
        delete user.password
        writeStore(store)
      }
      return setSession(user)
    },
    async register({ name, email, password }) {
      if (USE_API) {
        const result = await apiFetch('/api/v1/auth/register', {
          method: 'POST',
          body: JSON.stringify({ name, email, password }),
        })
        if (result.requiresEmailConfirmation) return result
        if (!result.token || !result.user) {
          throw new Error(result.message || 'The account service did not return a sign-in session.')
        }
        localStorage.setItem(API_TOKEN_KEY, result.token)
        if (result.refreshToken) localStorage.setItem(API_REFRESH_TOKEN_KEY, result.refreshToken)
        else localStorage.removeItem(API_REFRESH_TOKEN_KEY)
        localStorage.setItem(SESSION_KEY, JSON.stringify(result.user))
        return result.user
      }
      await delay()
      const normalizedEmail = normalizeEmail(email)
      const store = readStore()
      const normalizedName = String(name).trim()
      if (normalizedName.length < 2) throw new Error('Enter your full name.')
      if (String(password).length < 10) throw new Error('Use at least 10 characters for your password.')
      if (store.users.some((item) => normalizeEmail(item.email) === normalizedEmail)) {
        throw new Error('An account already exists for this email.')
      }
      const user = {
        id: createId('buyer'),
        name: normalizedName,
        email: normalizedEmail,
        passwordHash: await hashPassword(password),
        role: 'buyer',
        phone: '',
        createdAt: now(),
      }
      store.users.push(user)
      writeStore(store)
      return setSession(user)
    },
    async me() {
      if (USE_API) {
        if (!localStorage.getItem(API_TOKEN_KEY)) return null
        try {
          return await apiFetch('/api/v1/auth/me')
        } catch {
          localStorage.removeItem(API_TOKEN_KEY)
          localStorage.removeItem(API_REFRESH_TOKEN_KEY)
          localStorage.removeItem(SESSION_KEY)
          return null
        }
      }
      await delay()
      const session = readSession()
      if (!session) return null
      try {
        const user = readStore().users.find((item) => item.id === session.id)
        return publicUser(user)
      } catch {
        return null
      }
    },
    async logout() {
      if (USE_API) {
        if (localStorage.getItem(API_TOKEN_KEY)) {
          await apiFetch('/api/v1/auth/logout', { method: 'POST' })
        }
        localStorage.removeItem(API_TOKEN_KEY)
        localStorage.removeItem(API_REFRESH_TOKEN_KEY)
        localStorage.removeItem(SESSION_KEY)
        return
      }
      await delay()
      localStorage.removeItem(SESSION_KEY)
    },
    async exportData(userId) {
      if (USE_API) {
        return apiFetch(`/api/v1/users/${encodeURIComponent(userId)}/export`)
      }
      await delay()
      const currentUser = requireSession()
      if (currentUser.id !== userId) throw new Error('You can only export your own data.')
      const store = readStore()
      return {
        exportedAt: now(),
        profile: publicUser(currentUser),
        favorites: store.favorites[userId] || [],
        inquiries: store.leads.filter((item) => normalizeEmail(item.email) === normalizeEmail(currentUser.email)),
        viewings: store.viewings.filter((item) => normalizeEmail(item.email) === normalizeEmail(currentUser.email)),
        alerts: store.alerts.filter((item) => normalizeEmail(item.email) === normalizeEmail(currentUser.email)),
      }
    },
    async deleteAccount(userId) {
      if (USE_API) {
        await apiFetch(`/api/v1/users/${encodeURIComponent(userId)}`, { method: 'DELETE' })
        localStorage.removeItem(API_TOKEN_KEY)
        localStorage.removeItem(API_REFRESH_TOKEN_KEY)
        localStorage.removeItem(SESSION_KEY)
        return
      }
      await delay()
      const currentUser = requireSession()
      if (currentUser.id !== userId) throw new Error('You can only delete your own account.')
      const store = readStore()
      store.users = store.users.filter((item) => item.id !== userId)
      delete store.favorites[userId]
      writeStore(store)
      localStorage.removeItem(SESSION_KEY)
    },
    async changePassword(currentPassword, newPassword) {
      if (USE_API) {
        return apiFetch('/api/v1/auth/change-password', {
          method: 'POST',
          body: JSON.stringify({ currentPassword, newPassword }),
        })
      }
      await delay()
      const currentUser = requireSession()
      if (String(newPassword).length < 10) throw new Error('Use at least 10 characters for your new password.')
      if (typeof currentUser.password === 'string' && currentUser.password !== currentPassword) {
        throw new Error('Current password is incorrect.')
      }
      if (currentUser.passwordHash) {
        const valid = await verifyPassword(currentPassword, currentUser.passwordHash)
        if (!valid) throw new Error('Current password is incorrect.')
      }
      currentUser.passwordHash = await hashPassword(newPassword)
      delete currentUser.password
      const store = readStore()
      const account = store.users.find((item) => item.id === currentUser.id)
      if (account) {
        account.passwordHash = currentUser.passwordHash
        delete account.password
        writeStore(store)
      }
    },
    async updateProfile(userId, changes) {
      if (USE_API) {
        const user = await apiFetch(`/api/v1/users/${encodeURIComponent(userId)}`, {
          method: 'PATCH',
          body: JSON.stringify(changes),
        })
        localStorage.setItem(SESSION_KEY, JSON.stringify(user))
        return user
      }
      await delay()
      const currentUser = requireSession()
      if (currentUser.id !== userId) throw new Error('You can only update your own profile.')
      const store = readStore()
      const user = store.users.find((item) => item.id === userId)
      if (!user) throw new Error('Account not found.')
      const name = String(changes.name || '').trim()
      const email = normalizeEmail(changes.email)
      if (name.length < 2) throw new Error('Enter your full name.')
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid email address.')
      if (store.users.some((item) => item.id !== userId && normalizeEmail(item.email) === email)) {
        throw new Error('An account already exists for this email.')
      }
      user.name = name
      user.email = email
      user.phone = String(changes.phone || '').trim()
      writeStore(store)
      const session = setSession(user)
      return session
    },
  },
  async createLead(payload) {
    if (USE_API) return apiFetch('/api/v1/leads', { method: 'POST', body: JSON.stringify(payload) })
    await delay()
    const lead = {
      id: createId('lead'),
      ...payload,
      status: 'new',
      source: 'Website',
      createdAt: now(),
    }
    updateStore((store) => store.leads.unshift(lead))
    return { id: lead.id, status: lead.status }
  },
  async createViewing(payload) {
    if (USE_API) return apiFetch('/api/v1/viewings', { method: 'POST', body: JSON.stringify(payload) })
    await delay()
    const viewing = {
      id: createId('view'),
      ...payload,
      status: 'requested',
      createdAt: now(),
    }
    updateStore((store) => store.viewings.unshift(viewing))
    return { id: viewing.id, status: viewing.status }
  },
  async createAlert(payload) {
    if (USE_API) return apiFetch('/api/v1/alerts', { method: 'POST', body: JSON.stringify(payload) })
    await delay()
    const alert = {
      id: createId('alert'),
      ...payload,
      status: 'active',
      createdAt: now(),
    }
    updateStore((store) => store.alerts.unshift(alert))
    return { id: alert.id, status: alert.status }
  },
  async trackEvent(name, properties = {}) {
    if (USE_API) return apiFetch('/api/v1/analytics/events', { method: 'POST', body: JSON.stringify({ name, properties }) })
    await delay()
    updateStore((store) => store.analytics.unshift({
      id: createId('event'),
      name,
      properties,
      createdAt: now(),
    }))
  },
  favorites: {
    async get(userId) {
      if (USE_API) {
        const user = await apiFetch('/api/v1/auth/me')
        if (user.id !== userId) throw new Error('You can only access your own saved homes.')
        const data = await apiFetch(`/api/v1/users/${encodeURIComponent(userId)}/favorites`)
        return data.propertyIds || []
      }
      await delay()
      const currentUser = requireSession()
      if (currentUser.id !== userId) throw new Error('You can only access your own saved homes.')
      return readStore().favorites[userId] || []
    },
    async save(userId, propertyIds) {
      if (USE_API) {
        const data = await apiFetch(`/api/v1/users/${encodeURIComponent(userId)}/favorites`, {
          method: 'PUT',
          body: JSON.stringify({ propertyIds }),
        })
        return data.propertyIds || []
      }
      await delay()
      const currentUser = requireSession()
      if (currentUser.id !== userId) throw new Error('You can only update your own saved homes.')
      updateStore((store) => {
        store.favorites[userId] = [...new Set(propertyIds)]
      })
      return [...new Set(propertyIds)]
    },
  },
  properties: {
    async list() {
      if (USE_API) {
        const data = await apiFetch('/api/v1/properties?limit=50')
        return data.items || []
      }
      await delay()
      return clone(readStore().properties)
    },
    async create(payload) {
      if (USE_API) return apiFetch('/api/v1/admin/properties', { method: 'POST', body: JSON.stringify(payload) })
      await delay()
      requireSession('admin')
      const property = {
        ...payload,
        id: payload.id || createId('property').toUpperCase(),
        featured: Boolean(payload.featured),
        createdAt: now(),
      }
      updateStore((store) => store.properties.unshift(property))
      return clone(property)
    },
    async update(id, changes) {
      if (USE_API) return apiFetch(`/api/v1/admin/properties/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(changes) })
      await delay()
      requireSession('admin')
      let updated
      updateStore((store) => {
        const index = store.properties.findIndex((item) => item.id === id)
        if (index < 0) throw new Error('Property not found.')
        updated = { ...store.properties[index], ...changes, id }
        store.properties[index] = updated
      })
      return clone(updated)
    },
    async remove(id) {
      if (USE_API) return apiFetch(`/api/v1/admin/properties/${encodeURIComponent(id)}`, { method: 'DELETE' })
      await delay()
      requireSession('admin')
      updateStore((store) => {
        store.properties = store.properties.filter((item) => item.id !== id)
      })
    },
  },
  agents: {
    async list() {
      if (USE_API) return apiFetch('/api/v1/agents')
      await delay()
      return clone(readStore().agents)
    },
    async update(id, changes) {
      if (USE_API) return apiFetch(`/api/v1/admin/agents/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(changes) })
      await delay()
      requireSession('admin')
      let updated
      updateStore((store) => {
        const index = store.agents.findIndex((item) => item.id === id)
        if (index < 0) throw new Error('Agent not found.')
        updated = { ...store.agents[index], ...changes, id }
        store.agents[index] = updated
      })
      return clone(updated)
    },
  },
  admin: {
    async overview() {
      if (USE_API) return apiFetch('/api/v1/admin/overview')
      await delay()
      requireSession('admin')
      const store = readStore()
      return {
        properties: store.properties.length,
        leads: store.leads.length,
        viewings: store.viewings.length,
        alerts: store.alerts.length,
        activeLeads: store.leads.filter((item) => item.status !== 'closed' && item.status !== 'spam').length,
        confirmedViewings: store.viewings.filter((item) => item.status === 'confirmed').length,
        activeAlerts: store.alerts.filter((item) => item.status === 'active').length,
        events: store.analytics.length,
      }
    },
    async leads() {
      if (USE_API) return apiFetch('/api/v1/admin/leads')
      await delay()
      requireSession('admin')
      return clone(readStore().leads)
    },
    async updateLead(id, status) {
      if (USE_API) return apiFetch(`/api/v1/admin/leads/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ status }) })
      await delay()
      requireSession('admin')
      updateStore((store) => {
        const lead = store.leads.find((item) => item.id === id)
        if (!lead) throw new Error('Lead not found.')
        lead.status = status
        lead.updatedAt = now()
      })
    },
    async viewings() {
      if (USE_API) return apiFetch('/api/v1/admin/viewings')
      await delay()
      requireSession('admin')
      return clone(readStore().viewings)
    },
    async updateViewing(id, status) {
      if (USE_API) return apiFetch(`/api/v1/admin/viewings/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ status }) })
      await delay()
      requireSession('admin')
      updateStore((store) => {
        const viewing = store.viewings.find((item) => item.id === id)
        if (!viewing) throw new Error('Viewing not found.')
        viewing.status = status
        viewing.updatedAt = now()
      })
    },
    async alerts() {
      if (USE_API) return apiFetch('/api/v1/admin/alerts')
      await delay()
      requireSession('admin')
      return clone(readStore().alerts)
    },
    async updateAlert(id, status) {
      if (USE_API) return apiFetch(`/api/v1/admin/alerts/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ status }) })
      await delay()
      requireSession('admin')
      updateStore((store) => {
        const alert = store.alerts.find((item) => item.id === id)
        if (!alert) throw new Error('Alert not found.')
        alert.status = status
        alert.updatedAt = now()
      })
    },
    async analytics() {
      if (USE_API) return apiFetch('/api/v1/admin/analytics')
      await delay()
      requireSession('admin')
      return clone(readStore().analytics)
    },
  },
  client: {
    async overview(userId) {
      if (USE_API) return apiFetch('/api/v1/client/overview')
      await delay()
      const currentUser = requireSession()
      if (currentUser.id !== userId) throw new Error('You can only access your own private workspace.')
      const store = readStore()
      const favorites = store.favorites[userId] || []
      return {
        favorites: favorites.map((id) => store.properties.find((item) => item.id === id)).filter(Boolean),
        inquiries: store.leads.filter((item) => normalizeEmail(item.email) === normalizeEmail(currentUser.email)),
        viewings: store.viewings.filter((item) => normalizeEmail(item.email) === normalizeEmail(currentUser.email)),
        alerts: store.alerts.filter((item) => normalizeEmail(item.email) === normalizeEmail(currentUser.email)),
      }
    },
  },
}
