import { useState, type SubmitEvent } from 'react'
import { Account, ID } from 'appwrite'
import { ArrowRight, Eye, EyeOff } from 'lucide-react'
import { client } from '../lib/appwrite'
import { AuthLayout } from '../components/AuthLayout'

export function SignUp() {
  const [name, setName] = useState('')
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
      await account.create({
        userId: ID.unique(),
        email,
        password,
        name: name.trim() || undefined,
      })
      await account.createEmailPasswordSession({ email, password })
      window.location.href = '/'
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign up failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      eyebrow="JOIN MERIDIAN"
      title="Create your account"
      copy="Keep your saved homes, comparisons and property journey together in one private place."
      footer={<>Already have an account? <a href="/sign-in">Sign in</a></>}
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        {error ? <p className="auth-error" role="alert">{error}</p> : null}
        <label>
          Full name
          <input
            type="text"
            placeholder="Your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
          />
        </label>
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
              placeholder="At least 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              minLength={8}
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
          {submitting ? 'Creating account...' : 'Create account'}
          {!submitting && <ArrowRight size={16} />}
        </button>
      </form>
    </AuthLayout>
  )
}
