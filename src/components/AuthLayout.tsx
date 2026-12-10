import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Globe2, Heart } from 'lucide-react'

type AuthLayoutProps = {
  eyebrow: string
  title: string
  copy: string
  children: ReactNode
  footer: ReactNode
}

export function AuthLayout({ eyebrow, title, copy, children, footer }: AuthLayoutProps) {
  return (
    <main className="auth-page">
      <div className="auth-shell">
        <aside className="auth-story">
          <Link className="auth-brand" to="/">
            <span>M</span>
            <strong>MERIDIAN<small>GLOBAL ESTATES</small></strong>
          </Link>
          <div className="auth-story-copy">
            <p className="eyebrow">A PRIVATE WAY TO MOVE</p>
            <h1>Exceptional homes,<br />thoughtfully found.</h1>
            <p>Save the places that inspire you and keep every important detail close at hand.</p>
          </div>
          <div className="auth-benefits">
            <span><Heart size={17} /> Curate your favorite homes</span>
            <span><Globe2 size={17} /> Keep your global search together</span>
            <span><CheckCircle2 size={17} /> Private, secure account access</span>
          </div>
        </aside>
        <section className="auth-panel">
          <div className="auth-panel-inner">
            <p className="eyebrow">{eyebrow}</p>
            <h2>{title}</h2>
            <p className="auth-copy">{copy}</p>
            {children}
            <div className="auth-switch">{footer}</div>
          </div>
        </section>
      </div>
    </main>
  )
}
