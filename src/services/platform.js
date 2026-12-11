import propertiesSeed from '../data/properties.json'
import agentsSeed from '../data/agents.json'

const STORE_KEY = 'meridian-platform-v1'
const SESSION_KEY = 'meridian-session-v1'

const clone = (value) => JSON.parse(JSON.stringify(value))
const now = () => new Date().toISOString()
const delay = () => new Promise((resolve) => window.setTimeout(resolve, 180))

const seedStore = () => ({
  users: [
    {
      id: 'admin-demo',
      name: 'Meridian Administrator',
      email: 'admin@meridianestates.com',
      password: 'Meridian2026!',
      role: 'admin',
      phone: '+44 (0)20 7946 0123',
      createdAt: '2026-01-01T09:00:00.000Z',
    },
    {
      id: 'buyer-demo',
      name: 'Alex Morgan',
      email: 'buyer@meridianestates.com',
      password: 'Meridian2026!',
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
      await delay()
      const user = readStore().users.find((item) =>
        normalizeEmail(item.email) === normalizeEmail(email) && item.password === password)
      if (!user) throw new Error('The email or password is incorrect.')
      return setSession(user)
    },
    async register({ name, email, password }) {
      await delay()
      const normalizedEmail = normalizeEmail(email)
      const store = readStore()
      if (store.users.some((item) => normalizeEmail(item.email) === normalizedEmail)) {
        throw new Error('An account already exists for this email.')
      }
      const user = {
        id: createId('buyer'),
        name: String(name).trim(),
        email: normalizedEmail,
        password,
        role: 'buyer',
        phone: '',
        createdAt: now(),
      }
      store.users.push(user)
      writeStore(store)
      return setSession(user)
    },
    async me() {
      await delay()
      try {
        return JSON.parse(localStorage.getItem(SESSION_KEY))
      } catch {
        return null
      }
    },
    async logout() {
      await delay()
      localStorage.removeItem(SESSION_KEY)
    },
    async updateProfile(userId, changes) {
      await delay()
      const store = readStore()
      const user = store.users.find((item) => item.id === userId)
      if (!user) throw new Error('Account not found.')
      Object.assign(user, changes)
      writeStore(store)
      const session = setSession(user)
      return session
    },
  },
  async createLead(payload) {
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
      await delay()
      return readStore().favorites[userId] || []
    },
    async save(userId, propertyIds) {
      await delay()
      updateStore((store) => {
        store.favorites[userId] = [...new Set(propertyIds)]
      })
      return [...new Set(propertyIds)]
    },
  },
  properties: {
    async list() {
      await delay()
      return clone(readStore().properties)
    },
    async create(payload) {
      await delay()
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
      await delay()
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
      await delay()
      updateStore((store) => {
        store.properties = store.properties.filter((item) => item.id !== id)
      })
    },
  },
  agents: {
    async list() {
      await delay()
      return clone(readStore().agents)
    },
    async update(id, changes) {
      await delay()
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
      await delay()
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
      await delay()
      return clone(readStore().leads)
    },
    async updateLead(id, status) {
      await delay()
      updateStore((store) => {
        const lead = store.leads.find((item) => item.id === id)
        if (!lead) throw new Error('Lead not found.')
        lead.status = status
        lead.updatedAt = now()
      })
    },
    async viewings() {
      await delay()
      return clone(readStore().viewings)
    },
    async updateViewing(id, status) {
      await delay()
      updateStore((store) => {
        const viewing = store.viewings.find((item) => item.id === id)
        if (!viewing) throw new Error('Viewing not found.')
        viewing.status = status
        viewing.updatedAt = now()
      })
    },
    async alerts() {
      await delay()
      return clone(readStore().alerts)
    },
    async updateAlert(id, status) {
      await delay()
      updateStore((store) => {
        const alert = store.alerts.find((item) => item.id === id)
        if (!alert) throw new Error('Alert not found.')
        alert.status = status
        alert.updatedAt = now()
      })
    },
    async analytics() {
      await delay()
      return clone(readStore().analytics)
    },
  },
  client: {
    async overview(userId) {
      await delay()
      const store = readStore()
      const favorites = store.favorites[userId] || []
      return {
        favorites: favorites.map((id) => store.properties.find((item) => item.id === id)).filter(Boolean),
        inquiries: store.leads.filter((item) => item.email === 'buyer@meridianestates.com'),
        viewings: store.viewings.filter((item) => item.email === 'buyer@meridianestates.com'),
        alerts: store.alerts.filter((item) => item.email === 'buyer@meridianestates.com'),
      }
    },
  },
}
