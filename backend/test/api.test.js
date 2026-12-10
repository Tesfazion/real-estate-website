import { afterAll, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import { rm } from 'node:fs/promises'

vi.hoisted(() => {
  process.env.NODE_ENV = 'test'
  process.env.MERIDIAN_STORE_PATH = `${process.cwd()}/data/test-store.json`
})

import { app } from '../src/server.js'
import { updateStore } from '../src/store.js'
import { hashPassword } from '../src/auth.js'

afterAll(async () => {
  await rm(process.env.MERIDIAN_STORE_PATH, { force: true })
})

describe('Meridian API', () => {
  it('returns service health', async () => {
    const response = await request(app).get('/api/health')
    expect(response.status).toBe(200)
    expect(response.body.status).toBe('ok')
  })

  it('paginates property listings', async () => {
    const response = await request(app).get('/api/v1/properties?page=1&limit=9')
    expect(response.status).toBe(200)
    expect(response.body.items).toHaveLength(9)
    expect(response.body.total).toBe(24)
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
})
