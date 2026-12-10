import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'

function secret() {
  if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be set in production')
  }
  return process.env.JWT_SECRET || 'development-only-change-before-production'
}

export const hashPassword = (password) => bcrypt.hash(password, 12)
export const verifyPassword = (password, hash) => bcrypt.compare(password, hash)
export const signToken = (user) => jwt.sign({ sub: user.id, role: user.role }, secret(), { expiresIn: '1h' })

export function requireAuth(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '')
  if (!token) return res.status(401).json({ error: 'Authentication required' })
  try {
    req.user = jwt.verify(token, secret())
    return next()
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session' })
  }
}
