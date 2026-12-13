import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { verifyAuth } from '@supabase/server/core'

const isSupabaseAuth = () => process.env.SUPABASE_AUTH_MODE === 'supabase'

function secret() {
  if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be set in production')
  }
  return process.env.JWT_SECRET || 'development-only-change-before-production'
}

export const hashPassword = (password) => bcrypt.hash(password, 12)
export const verifyPassword = (password, hash) => bcrypt.compare(password, hash)
export const signToken = (user) => jwt.sign({ sub: user.id, role: user.role }, secret(), { expiresIn: '1h' })

export async function requireAuth(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '')
  if (!token) return res.status(401).json({ error: 'Authentication required' })
  if (isSupabaseAuth()) {
    try {
      const request = new Request('http://localhost/', { headers: { authorization: `Bearer ${token}` } })
      const { data, error } = await verifyAuth(request, {
        auth: 'user',
        issuer: `${process.env.SUPABASE_URL?.replace(/\/$/, '')}/auth/v1`,
      })
      if (error) return res.status(error.status).json({ error: error.message })
      const claims = data.userClaims
      const adminIds = new Set((process.env.SUPABASE_ADMIN_USER_IDS || '').split(',').map((id) => id.trim()).filter(Boolean))
      const isAdmin = claims.appMetadata?.role === 'admin' || adminIds.has(claims.id)
      req.user = {
        sub: claims.id,
        email: claims.email || '',
        role: isAdmin ? 'admin' : 'buyer',
        name: String(claims.userMetadata?.full_name || claims.userMetadata?.name || claims.email || 'Meridian client'),
      }
      return next()
    } catch (error) {
      return res.status(401).json({ error: error instanceof Error ? error.message : 'Invalid or expired session' })
    }
  }
  try {
    req.user = jwt.verify(token, secret())
    return next()
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session' })
  }
}
