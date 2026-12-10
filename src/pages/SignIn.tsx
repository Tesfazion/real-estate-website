import { useState, type SubmitEvent } from 'react'
import { Account } from 'appwrite'
import { ArrowRight, Eye, EyeOff } from 'lucide-react'
import { client } from '../lib/appwrite'
import { AuthLayout } from '../components/AuthLayout'

export function SignIn() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const account = new Account(client)
      await account.createEmailPasswordSession({ email, password })
      window.location.href = '/'
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      eyebrow="MERIDIAN ACCOUNT"
      title="Welcome back"
      copy="Sign in to return to your saved homes and continue your property journey."
      footer={<>New to Meridian? <a href="/sign-up">Create an account</a></>}
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        {error ? <p className="auth-error" role="alert">{error}</p> : null}
        <label>
          Email address
          <input
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </label>
        <label>
          Password
          <span className="auth-password">
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword((visible) => !visible)}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </span>
        </label>
        <button className="auth-submit" type="submit" disabled={submitting}>
          {submitting ? 'Signing in...' : 'Sign in'}
          {!submitting && <ArrowRight size={16} />}
        </button>
      </form>
    </AuthLayout>
  )
}
