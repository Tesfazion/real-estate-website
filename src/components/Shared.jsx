import { Link, NavLink } from 'react-router-dom'
import { ArrowRight, ArrowUp, BedDouble, Building2, Heart, Menu, Scale, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useApp } from '../context/useApp'
import { formatPrice } from '../utils/format'
import { api } from '../services/api'

const currentYear = new Date().getFullYear()

export function Header() {
  const { favorites, compare, currency, language, theme, user, signOut, setCurrency, setLanguage, setTheme } = useApp()
  const [open, setOpen] = useState(false)
  const navLabels = {
    EN: ['Properties', 'Destinations', 'Services', 'About', 'Contact', 'Speak to an advisor'],
    AR: ['العقارات', 'الوجهات', 'الخدمات', 'من نحن', 'اتصل بنا', 'تحدث إلى مستشار'],
  }
  const labels = navLabels[language] || navLabels.EN
  const links = [['Properties', '/properties'], ['Destinations', '/destinations'], ['Services', '/services'], ['About', '/about'], ['Contact', '/contact']]
  return <header className="site-header">
    <div className="utility"><span>Independent perspective. Exceptional homes. <strong>Concept demo</strong></span><div className="utility-controls">
      <label className="sr-only" htmlFor="currency">Currency</label><select id="currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>{['USD','EUR','GBP','AED','ETB'].map(x => <option key={x}>{x}</option>)}</select>
      <label className="sr-only" htmlFor="language">Language</label><select id="language" value={language} onChange={(e) => setLanguage(e.target.value)}>{['EN','AR'].map(x => <option key={x}>{x}</option>)}</select>
      <button className="text-button" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} aria-label="Toggle color theme">{theme === 'light' ? 'Light' : 'Dark'}</button>
    </div></div>
    <div className="nav-wrap">
      <Link to="/" className="brand" aria-label="Meridian Global Estates home"><span className="brand-mark">M</span><span>MERIDIAN<small>GLOBAL ESTATES</small></span></Link>
      <button className="mobile-menu" onClick={() => setOpen(!open)} aria-label="Toggle navigation" aria-expanded={open} aria-controls="primary-navigation">{open ? <X/> : <Menu/>}</button>
      <nav id="primary-navigation" className={open ? 'main-nav open' : 'main-nav'}>{links.map(([name, path], index) => <NavLink key={name} onClick={() => setOpen(false)} to={path}>{labels[index]}</NavLink>)}<Link className="mobile-auth-link" onClick={() => setOpen(false)} to={user ? (user.role === 'admin' ? '/admin' : '/dashboard') : '/sign-in'}>{user ? 'Dashboard' : 'Sign in'}</Link></nav>
      <div className="nav-actions"><Link to="/favorites" className="icon-link" aria-label="Saved properties"><Heart size={18}/><span>{favorites.length}</span></Link><Link to="/compare" className="icon-link" aria-label="Compare properties"><Scale size={18}/><span>{compare.length}</span></Link>{user ? <><Link className="text-button" to={user.role === 'admin' ? '/admin' : '/dashboard'}>Dashboard</Link><button className="text-button" onClick={signOut}>Sign out</button></> : <Link className="text-button" to="/sign-in">Sign in</Link>}<Link className="button button-dark nav-cta" to="/contact">{labels[5]} <ArrowRight size={15}/></Link></div>
    </div>
  </header>
}

export function Footer() {
  const { notify } = useApp()
  const [newsletterBusy, setNewsletterBusy] = useState(false)
  const [newsletterStatus, setNewsletterStatus] = useState('')
  async function subscribe(event) {
    event.preventDefault()
    const form = event.currentTarget
    const email = String(new FormData(form).get('email') || '')
    setNewsletterBusy(true)
    setNewsletterStatus('')
    try {
      await api.createAlert({ email, consent: true, propertyType: 'Newsletter' })
      form.reset()
      setNewsletterStatus('You are subscribed to Meridian notes.')
      notify('You are subscribed to Meridian notes.')
    } catch (error) {
      setNewsletterStatus(error.message)
      notify(error.message)
    } finally {
      setNewsletterBusy(false)
    }
  }
  return <footer className="footer">
    <div className="footer-top">
      <div><Link to="/" className="brand footer-brand"><span className="brand-mark">M</span><span>MERIDIAN<small>GLOBAL ESTATES</small></span></Link><p>Considered real estate for a life well lived.</p></div>
      <div><h4>Explore</h4><Link to="/properties">Properties</Link><Link to="/destinations">Destinations</Link><Link to="/services">Our services</Link></div>
      <div><h4>Meridian</h4><Link to="/about">Our story</Link><Link to="/contact">Contact us</Link><Link to="/favorites">Saved homes</Link></div>
      <div><h4>Get in touch</h4><a href="mailto:hello@meridianestates.com">hello@meridianestates.com</a><a href="tel:+251983708869">+251983708869</a><span>London · Dubai · New York</span><form className="newsletter" onSubmit={subscribe}><label className="sr-only" htmlFor="newsletter">Email address</label><input id="newsletter" name="email" type="email" required placeholder="Email address"/><button aria-label="Subscribe" disabled={newsletterBusy}>{newsletterBusy?'…':'→'}</button><label className="newsletter-consent"><input type="checkbox" required/> I agree to receive Meridian notes.</label>{newsletterStatus&&<small className="newsletter-status" role="status">{newsletterStatus}</small>}</form></div>
    </div>
    <div className="footer-bottom"><span>© {currentYear} Meridian Global Estates</span><span><Link to="/privacy">Privacy</Link> · <Link to="/terms">Terms</Link></span><span>Real estate, viewed differently.</span></div>
  </footer>
}

export function BackToTop() {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 500)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return visible ? <button className="back-top" aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}><ArrowUp size={18}/></button> : null
}

export function Toast() {
  const { toast } = useApp()
  return toast ? <div role="status" className="toast"><span className="toast-dot"/> {toast}</div> : null
}

export function PageIntro({ eyebrow, title, copy, image }) {
  return <section className={`page-intro ${image ? 'has-image' : ''}`} style={image ? { backgroundImage: `url(${image})` } : {}}>
    <div className="container"><p className="eyebrow">{eyebrow}</p><h1>{title}</h1>{copy && <p className="intro-copy">{copy}</p>}</div>
  </section>
}

export function SectionTitle({ eyebrow, title, copy, link, to = '/properties' }) {
  return <div className="section-title"><div><p className="eyebrow">{eyebrow}</p><h2>{title}</h2>{copy && <p>{copy}</p>}</div>{link && <Link className="text-link" to={to}>{link}<ArrowRight size={16}/></Link>}</div>
}

export function PropertyCard({ property }) {
  const { favorites, compare, toggleFavorite, toggleCompare, currency } = useApp()
  return <motion.article className="property-card" initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.12 }} transition={{ duration: 0.35 }}>
    <div className="property-image"><Link to={`/properties/${property.id}`}><img src={property.image} alt={`Concept property image for ${property.title}`} loading="lazy" decoding="async" width="1200" height="800"/></Link><span className="property-status">{property.status}</span><span className="property-concept">Concept image</span><button aria-label={favorites.includes(property.id) ? 'Remove favorite' : 'Save property'} className={`favorite-button ${favorites.includes(property.id) ? 'active' : ''}`} onClick={() => toggleFavorite(property.id)}><Heart size={18} fill={favorites.includes(property.id) ? 'currentColor' : 'none'}/></button></div>
    <div className="property-details"><p className="property-location">{property.location.neighborhood}, {property.location.city}</p><Link to={`/properties/${property.id}`} className="property-title">{property.title}</Link><div className="property-meta"><span><BedDouble size={16}/>{property.bedrooms} beds</span><span><Building2 size={16}/>{property.area} m²</span><button className={`compare-toggle ${compare.includes(property.id) ? 'selected' : ''}`} onClick={() => toggleCompare(property.id)}><Scale size={15}/>{compare.includes(property.id) ? 'Added' : 'Compare'}</button></div><div className="property-price">{formatPrice(property.basePriceUsd || property.price, currency)} <small>{property.status === 'For Rent' ? '/ month' : ''}</small></div></div>
  </motion.article>
}

export function PropertyGrid({ items = [], className = '' }) {
  if (!items.length) return <div className={`property-grid ${className}`}><div className="empty-state"><Building2 size={32}/><h3>No homes found</h3><p>Try adjusting your filters to explore more of our collection.</p><Link className="button button-outline" to="/properties">Browse all properties</Link></div></div>
  return <div className={`property-grid ${className}`}>{items.map(property => <PropertyCard key={property.id} property={property}/>)}</div>
}
