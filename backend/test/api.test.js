import { afterAll, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import { readdir, rm } from 'node:fs/promises'
import path from 'node:path'

vi.hoisted(() => {
  process.env.NODE_ENV = 'test'
  process.env.SUPABASE_AUTH_MODE = 'local'
  process.env.MERIDIAN_STORE_PATH = `${process.cwd()}/data/test-store-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}.json`
})

import { app } from '../src/server.js'
import { updateStore } from '../src/store.js'
import { hashPassword } from '../src/auth.js'

afterAll(async () => {
  const storePath = process.env.MERIDIAN_STORE_PATH
  await rm(storePath, { force: true })
  const directory = path.dirname(storePath)
  const prefix = `${path.basename(storePath)}.`
  const temporaryFiles = await readdir(directory)
  await Promise.all(temporaryFiles
    .filter((name) => name.startsWith(prefix) && (name.endsWith('.tmp') || name.endsWith('.bak')))
    .map((name) => rm(path.join(directory, name), { force: true })))
})

describe('Meridian API', () => {
  it('returns service health', async () => {
    const response = await request(app).get('/api/health')
    expect(response.status).toBe(200)
    expect(response.body.status).toBe('ok')
  })

  it('returns service readiness', async () => {
    const response = await request(app).get('/api/ready')
    expect(response.status).toBe(200)
    expect(response.body.status).toBe('ready')
  })

  it('paginates property listings', async () => {
    const response = await request(app).get('/api/v1/properties?page=1&limit=9')
    expect(response.status).toBe(200)
    expect(response.body.items).toHaveLength(9)
    expect(response.body.total).toBe(24)
  })

  it('uses safe pagination defaults for invalid values', async () => {
    const response = await request(app).get('/api/v1/properties?page=invalid&limit=invalid')
    expect(response.status).toBe(200)
    expect(response.body.page).toBe(1)
    expect(response.body.pageSize).toBe(9)
  })

  it('filters properties by city', async () => {
    const response = await request(app).get('/api/v1/properties?city=Dubai')
    expect(response.status).toBe(200)
    expect(response.body.items.every((item) => item.location.city === 'Dubai')).toBe(true)
  })

  it('rejects invalid leads', async () => {
    const response = await request(app).post('/api/v1/leads').send({ email: 'invalid' })
    expect(response.status).toBe(400)
  })

  it('accepts consented leads', async () => {
    const response = await request(app).post('/api/v1/leads').send({
      firstName: 'Aylin',
      lastName: 'Miller',
      email: 'aylin@example.com',
      interest: 'Buying a property',
      message: 'Please contact me.',
      consent: true,
    })
    expect(response.status).toBe(201)
    expect(response.body.id).toBeTruthy()
  })

  it('rejects malformed JSON', async () => {
    const response = await request(app)
      .post('/api/v1/leads')
      .set('Content-Type', 'application/json')
      .send('{')
    expect(response.status).toBe(400)
    expect(response.body.error).toBe('Malformed JSON')
  })

  it('accepts viewing requests and alerts', async () => {
    const viewing = await request(app).post('/api/v1/viewings').send({
      name: 'Aylin Miller',
      email: 'aylin@example.com',
      date: '2027-01-15',
      message: 'Please arrange a visit.',
      propertyId: 'MG-1001',
      consent: true,
    })
    expect(viewing.status).toBe(201)

    const alert = await request(app).post('/api/v1/alerts').send({
      email: 'aylin@example.com',
      city: 'Dubai',
      maxPrice: 5000000,
      propertyType: 'Villa',
      consent: true,
    })
    expect(alert.status).toBe(201)
  })

  it('rejects viewings for unknown properties', async () => {
    const response = await request(app).post('/api/v1/viewings').send({
      name: 'Unknown Property',
      email: 'unknown@example.com',
      date: '2027-01-15',
      propertyId: 'NOT-A-REAL-PROPERTY',
      consent: true,
    })
    expect(response.status).toBe(400)
    expect(response.body.error).toBe('Unknown property')
  })

  it('registers a buyer and protects favorites', async () => {
    const register = await request(app).post('/api/v1/auth/register').send({
      name: 'Test Buyer',
      email: 'buyer@example.com',
      password: 'long-test-password',
    })
    expect(register.status).toBe(201)
    expect(register.body.token).toBeTruthy()

    const forbidden = await request(app)
      .put('/api/v1/users/another-user/favorites')
      .set('Authorization', `Bearer ${register.body.token}`)
      .send({ propertyIds: ['MG-1001'] })
    expect(forbidden.status).toBe(403)

    const allowed = await request(app)
      .put(`/api/v1/users/${register.body.user.id}/favorites`)
      .set('Authorization', `Bearer ${register.body.token}`)
      .send({ propertyIds: ['MG-1001'] })
    expect(allowed.status).toBe(200)
    expect(allowed.body.propertyIds).toEqual(['MG-1001'])

    const retrieved = await request(app)
      .get(`/api/v1/users/${register.body.user.id}/favorites`)
      .set('Authorization', `Bearer ${register.body.token}`)
    expect(retrieved.status).toBe(200)
    expect(retrieved.body.propertyIds).toEqual(['MG-1001'])
  })

  it('requires an admin role for lead administration', async () => {
    const passwordHash = await hashPassword('long-test-password')
    await updateStore((store) => {
      store.users.push({
        id: 'admin-test',
        name: 'Admin',
        email: 'admin@example.com',
        passwordHash,
        role: 'admin',
        createdAt: new Date().toISOString(),
      })
    })
    const login = await request(app).post('/api/v1/auth/login').send({
      email: 'admin@example.com',
      password: 'long-test-password',
    })
    expect(login.status).toBe(200)

    const authorized = await request(app)
      .get('/api/v1/admin/leads')
      .set('Authorization', `Bearer ${login.body.token}`)
    expect(authorized.status).toBe(200)

    const unauthorized = await request(app).get('/api/v1/admin/leads')
    expect(unauthorized.status).toBe(401)
  })

  it('supports authenticated profile, password, and privacy operations', async () => {
    const register = await request(app).post('/api/v1/auth/register').send({
      name: 'Privacy User',
      email: 'privacy@example.com',
      password: 'initial-long-password',
    })
    expect(register.status).toBe(201)
    const token = register.body.token
    const userId = register.body.user.id

    const me = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`)
    expect(me.status).toBe(200)
    expect(me.body.email).toBe('privacy@example.com')

    const changed = await request(app)
      .post('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'initial-long-password', newPassword: 'replacement-long-password' })
    expect(changed.status).toBe(200)
    expect(changed.body.changed).toBe(true)

    const exported = await request(app)
      .get(`/api/v1/users/${userId}/export`)
      .set('Authorization', `Bearer ${token}`)
    expect(exported.status).toBe(200)
    expect(exported.body.profile.email).toBe('privacy@example.com')

    const deleted = await request(app)
      .delete(`/api/v1/users/${userId}`)
      .set('Authorization', `Bearer ${token}`)
    expect(deleted.status).toBe(200)
    expect(deleted.body.deleted).toBe(true)
  })

  it('allows administrators to update viewing and alert statuses', async () => {
    const passwordHash = await hashPassword('another-admin-password')
    await updateStore((store) => {
      store.users.push({
        id: 'status-admin',
        name: 'Status Admin',
        email: 'status-admin@example.com',
        passwordHash,
        role: 'admin',
        createdAt: new Date().toISOString(),
      })
      store.viewings.push({
        id: 'status-viewing',
        name: 'Status User',
        email: 'status@example.com',
        date: '2027-02-01',
        propertyId: 'MG-1001',
        status: 'requested',
      })
      store.alerts.push({
        id: 'status-alert',
        email: 'status@example.com',
        city: 'Dubai',
        status: 'active',
      })
    })
    const login = await request(app).post('/api/v1/auth/login').send({
      email: 'status-admin@example.com',
      password: 'another-admin-password',
    })
    const token = login.body.token

    const viewing = await request(app)
      .patch('/api/v1/admin/viewings/status-viewing')
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'confirmed' })
    expect(viewing.status).toBe(200)

    const alert = await request(app)
      .patch('/api/v1/admin/alerts/status-alert')
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'paused' })
    expect(alert.status).toBe(200)
  })

  it('supports verified admin property CRUD', async () => {
    const passwordHash = await hashPassword('property-admin-password')
    await updateStore((store) => {
      store.users.push({
        id: 'property-admin',
        name: 'Property Admin',
        email: 'property-admin@example.com',
        passwordHash,
        role: 'admin',
        createdAt: new Date().toISOString(),
      })
    })
    const login = await request(app).post('/api/v1/auth/login').send({
      email: 'property-admin@example.com',
      password: 'property-admin-password',
    })
    const token = login.body.token

    const created = await request(app)
      .post('/api/v1/admin/properties')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Test Residence',
        location: { city: 'Dubai', country: 'UAE', neighborhood: 'Test District', lat: 25.2, lng: 55.2 },
        type: 'Apartment',
        status: 'For Sale',
        basePriceUsd: 1000000,
        price: 1000000,
        bedrooms: 2,
        bathrooms: 2,
        area: 150,
        featured: false,
      })
    expect(created.status).toBe(201)
    expect(created.body.verification).toBe('pending')

    const updated = await request(app)
      .patch(`/api/v1/admin/properties/${created.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Verified Test Residence', verification: 'verified' })
    expect(updated.status).toBe(200)
    expect(updated.body.verification).toBe('verified')

    const removed = await request(app)
      .delete(`/api/v1/admin/properties/${created.body.id}`)
      .set('Authorization', `Bearer ${token}`)
    expect(removed.status).toBe(200)
  })

  it('uses Supabase Auth for API-backed registration and login', async () => {
    const previousMode = process.env.SUPABASE_AUTH_MODE
    process.env.SUPABASE_AUTH_MODE = 'supabase'
    vi.stubGlobal('fetch', vi.fn(async (_url, options) => {
      const requestBody = JSON.parse(options.body)
      const user = {
        id: 'supabase-user',
        email: requestBody.email,
        user_metadata: { full_name: requestBody.data?.full_name || 'Supabase Buyer' },
        app_metadata: {},
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          access_token: 'supabase-access-token',
          refresh_token: 'supabase-refresh-token',
          user,
        }),
      }
    }))
    try {
      const register = await request(app).post('/api/v1/auth/register').send({
        name: 'Supabase Buyer',
        email: 'supabase@example.com',
        password: 'supabase-long-password',
      })
      expect(register.status).toBe(201)
      expect(register.body.token).toBe('supabase-access-token')
      expect(register.body.refreshToken).toBe('supabase-refresh-token')
      expect(register.body.user.id).toBe('supabase-user')
      expect(register.body.user.role).toBe('buyer')

      const login = await request(app).post('/api/v1/auth/login').send({
        email: 'supabase@example.com',
        password: 'supabase-long-password',
      })
      expect(login.status).toBe(200)
      expect(login.body.user.email).toBe('supabase@example.com')
    } finally {
      vi.unstubAllGlobals()
      process.env.SUPABASE_AUTH_MODE = previousMode
    }
  })

  it('asks Supabase users with pending confirmation to verify email', async () => {
    const previousMode = process.env.SUPABASE_AUTH_MODE
    process.env.SUPABASE_AUTH_MODE = 'supabase'
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ user: { id: 'pending-user', email: 'pending@example.com' } }),
    })))
    try {
      const response = await request(app).post('/api/v1/auth/register').send({
        name: 'Pending Buyer',
        email: 'pending@example.com',
        password: 'pending-long-password',
      })
      expect(response.status).toBe(202)
      expect(response.body.requiresEmailConfirmation).toBe(true)
      expect(response.body.message).toMatch(/verify your email/i)
    } finally {
      vi.unstubAllGlobals()
      process.env.SUPABASE_AUTH_MODE = previousMode
    }
  })
})
