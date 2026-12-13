import { useEffect, useMemo, useState } from 'react'
import {
  BarChart3,
  Bell,
  Building2,
  CalendarDays,
  ChevronDown,
  CircleUserRound,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Plus,
  Search,
  Settings as SettingsIcon,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react'
import { useApp } from '../context/useApp'
import { platformApi } from '../services/platform'

const tabs = [
  ['overview', 'Overview', LayoutDashboard],
  ['leads', 'Leads', Mail],
  ['viewings', 'Viewings', CalendarDays],
  ['properties', 'Properties', Building2],
  ['agents', 'Agents', Users],
  ['alerts', 'Alerts', Bell],
  ['analytics', 'Analytics', BarChart3],
  ['settings', 'Settings', SettingsIcon],
]

const statusOptions = {
  leads: ['new', 'contacted', 'qualified', 'closed', 'spam'],
  viewings: ['requested', 'confirmed', 'completed', 'cancelled'],
  alerts: ['active', 'paused', 'closed'],
}

function AdminLogin() {
  const { login } = useApp()
  const [email, setEmail] = useState(import.meta.env?.VITE_USE_API === 'true' ? '' : 'admin@meridianestates.com')
  const [password, setPassword] = useState(import.meta.env?.VITE_USE_API === 'true' ? '' : 'Meridian2026!')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const user = await login({ email, password })
      if (user.role !== 'admin') throw new Error('This account does not have administrator access.')
    } catch (error) {
      setError(error.message)
    } finally {
      setBusy(false)
    }
  }

  return <main className="dashboard-login">
    <form className="dashboard-login-card" onSubmit={submit}>
      <span className="dashboard-login-icon"><ShieldCheck /></span>
      <p className="eyebrow">MERIDIAN OPERATIONS</p>
      <h1>Administrator portal</h1>
      <p>Manage listings, client enquiries, viewings, alerts and business performance.</p>
      {error && <div className="dashboard-error" role="alert">{error}</div>}
      <label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
      <label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
      <button className="button button-dark" disabled={busy}>{busy ? 'Signing in...' : 'Open administrator dashboard'}</button>
      <small>Demo administrator: admin@meridianestates.com / Meridian2026!</small>
    </form>
  </main>
}

function StatCard({ label, value, detail, icon: Icon }) {
  return <article className="dashboard-stat">
    <span><Icon /></span>
    <div><small>{label}</small><strong>{value}</strong><p>{detail}</p></div>
  </article>
}

function Overview({ data }) {
  const eventCounts = useMemo(() => {
    const counts = {}
    data.analytics.forEach((event) => {
      counts[event.name] = (counts[event.name] || 0) + 1
    })
    return Object.entries(counts).sort((a, b) => b[1] - a[1])
  }, [data.analytics])

  return <>
    <div className="dashboard-page-title"><div><p className="eyebrow">OPERATIONS OVERVIEW</p><h1>Good morning, Meridian team.</h1><p>Here is the latest activity across your property platform.</p></div><span>Live demo data</span></div>
    <div className="dashboard-stats">
      <StatCard label="Properties" value={data.overview.properties} detail="Published and draft listings" icon={Building2}/>
      <StatCard label="Active leads" value={data.overview.activeLeads} detail="Awaiting qualification or follow-up" icon={Mail}/>
      <StatCard label="Viewings" value={data.overview.viewings} detail={`${data.overview.confirmedViewings} confirmed`} icon={CalendarDays}/>
      <StatCard label="Property alerts" value={data.overview.activeAlerts} detail="Active client notifications" icon={Bell}/>
    </div>
    <div className="dashboard-grid">
      <section className="dashboard-panel">
        <div className="dashboard-panel-heading"><div><h2>Recent enquiries</h2><p>Latest leads requiring attention</p></div></div>
        <div className="dashboard-table">
          <table><thead><tr><th>Client</th><th>Interest</th><th>Status</th><th>Received</th></tr></thead><tbody>
            {data.leads.slice(0, 5).map((lead) => <tr key={lead.id}><td><strong>{lead.firstName} {lead.lastName}</strong><small>{lead.email}</small></td><td>{lead.interest}</td><td><span className={`status-pill status-${lead.status}`}>{lead.status}</span></td><td>{new Date(lead.createdAt).toLocaleDateString()}</td></tr>)}
          </tbody></table>
        </div>
      </section>
      <section className="dashboard-panel">
        <div className="dashboard-panel-heading"><div><h2>Activity mix</h2><p>Top platform events</p></div></div>
        <div className="dashboard-bars">{eventCounts.map(([name, count]) => <div key={name}><span>{name.replaceAll('_', ' ')}</span><div><i style={{ width: `${Math.max(12, count / Math.max(...eventCounts.map(([, value]) => value)) * 100)}%` }}/></div><strong>{count}</strong></div>)}</div>
      </section>
    </div>
  </>
}

function LeadTable({ leads, onUpdate }) {
  const [query, setQuery] = useState('')
  const filtered = leads.filter((lead) => `${lead.firstName} ${lead.lastName} ${lead.email} ${lead.interest}`.toLowerCase().includes(query.toLowerCase()))
  return <section className="dashboard-panel dashboard-panel-full">
    <div className="dashboard-panel-heading"><div><h2>Lead management</h2><p>Qualify enquiries and keep every client conversation moving.</p></div><label className="dashboard-search"><Search/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search leads"/></label></div>
    <div className="dashboard-table"><table><thead><tr><th>Client</th><th>Interest</th><th>Source</th><th>Status</th><th>Received</th></tr></thead><tbody>{filtered.map((lead) => <tr key={lead.id}><td><strong>{lead.firstName} {lead.lastName}</strong><small>{lead.email}</small></td><td>{lead.interest}</td><td>{lead.source || 'Website'}</td><td><select className={`status-select status-${lead.status}`} value={lead.status} onChange={(event) => onUpdate(lead.id, event.target.value)}>{statusOptions.leads.map((status) => <option key={status}>{status}</option>)}</select></td><td>{new Date(lead.createdAt).toLocaleDateString()}</td></tr>)}</tbody></table></div>
  </section>
}

function ViewingTable({ viewings, properties, onUpdate }) {
  return <section className="dashboard-panel dashboard-panel-full">
    <div className="dashboard-panel-heading"><div><h2>Viewing requests</h2><p>Coordinate private appointments and property tours.</p></div></div>
    <div className="dashboard-table"><table><thead><tr><th>Client</th><th>Property</th><th>Date</th><th>Status</th><th>Notes</th></tr></thead><tbody>{viewings.map((viewing) => {
      const property = properties.find((item) => item.id === viewing.propertyId)
      return <tr key={viewing.id}><td><strong>{viewing.name}</strong><small>{viewing.email}</small></td><td>{property?.title || viewing.propertyId}</td><td>{viewing.date}</td><td><select className={`status-select status-${viewing.status}`} value={viewing.status} onChange={(event) => onUpdate(viewing.id, event.target.value)}>{statusOptions.viewings.map((status) => <option key={status}>{status}</option>)}</select></td><td>{viewing.message || '—'}</td></tr>
    })}</tbody></table></div>
  </section>
}

function PropertyEditor({ property, onClose, onSave }) {
  const [form, setForm] = useState(() => ({
    id: property?.id || '',
    title: property?.title || '',
    type: property?.type || 'Apartment',
    status: property?.status || 'For Sale',
    city: property?.location?.city || '',
    neighborhood: property?.location?.neighborhood || '',
    country: property?.location?.country || '',
    price: property?.basePriceUsd || property?.price || 1000000,
    bedrooms: property?.bedrooms || 2,
    bathrooms: property?.bathrooms || 2,
    area: property?.area || 150,
    featured: property?.featured || false,
  }))

  function change(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function submit(event) {
    event.preventDefault()
    onSave({
      id: form.id,
      title: form.title,
      type: form.type,
      status: form.status,
      location: { city: form.city, neighborhood: form.neighborhood, country: form.country, lat: property?.location?.lat || 25.2, lng: property?.location?.lng || 55.2 },
      basePriceUsd: Number(form.price),
      price: Number(form.price),
      currency: 'USD',
      bedrooms: Number(form.bedrooms),
      bathrooms: Number(form.bathrooms),
      area: Number(form.area),
      featured: form.featured,
      image: property?.image || 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85',
      images: property?.images || ['https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85'],
      description: property?.description || 'A carefully presented residence with considered finishes and a strong sense of place.',
      features: property?.features || ['Concierge service', 'Secure parking'],
      agentId: property?.agentId || 'AG-1',
      yearBuilt: property?.yearBuilt || 2024,
      verification: property?.verification || 'platform-managed',
      priceSource: property?.priceSource || 'Platform estimate',
    })
  }

  return <div className="dashboard-modal" role="dialog" aria-modal="true" aria-label="Property editor"><form onSubmit={submit}><div className="dashboard-modal-heading"><div><p className="eyebrow">{property ? 'EDIT PROPERTY' : 'NEW PROPERTY'}</p><h2>{property ? 'Update listing' : 'Create a listing'}</h2></div><button type="button" onClick={onClose} aria-label="Close"><X/></button></div><div className="dashboard-form-grid">
    <label>Listing title<input value={form.title} onChange={(event) => change('title', event.target.value)} required /></label>
    <label>Property type<select value={form.type} onChange={(event) => change('type', event.target.value)}>{['Apartment','Penthouse','Residence','Villa'].map((item) => <option key={item}>{item}</option>)}</select></label>
    <label>Status<select value={form.status} onChange={(event) => change('status', event.target.value)}><option>For Sale</option><option>For Rent</option></select></label>
    <label>USD price<input type="number" value={form.price} onChange={(event) => change('price', event.target.value)} required /></label>
    <label>City<input value={form.city} onChange={(event) => change('city', event.target.value)} required /></label>
    <label>Neighborhood<input value={form.neighborhood} onChange={(event) => change('neighborhood', event.target.value)} required /></label>
    <label>Country<input value={form.country} onChange={(event) => change('country', event.target.value)} required /></label>
    <label>Bedrooms<input type="number" min="1" value={form.bedrooms} onChange={(event) => change('bedrooms', event.target.value)} /></label>
    <label>Bathrooms<input type="number" min="1" value={form.bathrooms} onChange={(event) => change('bathrooms', event.target.value)} /></label>
    <label>Area m²<input type="number" min="1" value={form.area} onChange={(event) => change('area', event.target.value)} /></label>
    <label className="dashboard-checkbox"><input type="checkbox" checked={form.featured} onChange={(event) => change('featured', event.target.checked)} /> Featured listing</label>
  </div><div className="dashboard-modal-actions"><button type="button" className="button button-outline" onClick={onClose}>Cancel</button><button className="button button-dark">Save listing</button></div></form></div>
}

function PropertyTable({ properties, onSave, onRemove }) {
  const [editor, setEditor] = useState(null)
  const [query, setQuery] = useState('')
  const filtered = properties.filter((property) => `${property.title} ${property.location.city} ${property.location.country}`.toLowerCase().includes(query.toLowerCase()))

  async function save(payload) {
    await onSave(payload)
    setEditor(null)
  }

  return <section className="dashboard-panel dashboard-panel-full">
    <div className="dashboard-panel-heading"><div><h2>Property portfolio</h2><p>Create, update and publish the live collection.</p></div><div className="dashboard-heading-actions"><label className="dashboard-search"><Search/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search properties"/></label><button className="button button-dark" onClick={() => setEditor({})}><Plus/>Add property</button></div></div>
    <div className="dashboard-table"><table><thead><tr><th>Property</th><th>Location</th><th>Status</th><th>Price</th><th>Featured</th><th>Actions</th></tr></thead><tbody>{filtered.map((property) => <tr key={property.id}><td><strong>{property.title}</strong><small>{property.id}</small></td><td>{property.location.city}, {property.location.country}</td><td><span className={`status-pill status-${property.status === 'For Sale' ? 'qualified' : 'contacted'}`}>{property.status}</span></td><td>${Number(property.basePriceUsd || property.price).toLocaleString()}</td><td>{property.featured ? 'Yes' : 'No'}</td><td><button className="dashboard-link" onClick={() => setEditor(property)}>Edit</button><button className="dashboard-link dashboard-link-danger" onClick={() => onRemove(property.id)}>Remove</button></td></tr>)}</tbody></table></div>
    {editor && <PropertyEditor property={editor.id ? editor : null} onClose={() => setEditor(null)} onSave={save}/>}
  </section>
}

function AgentTable({ agents, onUpdate }) {
  return <section className="dashboard-panel dashboard-panel-full">
    <div className="dashboard-panel-heading"><div><h2>Advisor directory</h2><p>Maintain advisor profiles and market coverage.</p></div></div>
    <div className="dashboard-agent-grid">{agents.map((agent) => <article key={agent.id}><img src={agent.image} alt={agent.name}/><div><h3>{agent.name}</h3><p>{agent.role}</p><small>{agent.markets.join(' · ')}</small></div><label>Phone<input value={agent.phone} onChange={(event) => onUpdate(agent.id, { phone: event.target.value })}/></label></article>)}</div>
  </section>
}

function AlertTable({ alerts, onUpdate }) {
  return <section className="dashboard-panel dashboard-panel-full">
    <div className="dashboard-panel-heading"><div><h2>Property alerts</h2><p>Manage saved search notifications for clients.</p></div></div>
    <div className="dashboard-table"><table><thead><tr><th>Client</th><th>Market</th><th>Type</th><th>Status</th><th>Created</th></tr></thead><tbody>{alerts.map((alert) => <tr key={alert.id}><td><strong>{alert.email}</strong></td><td>{alert.city || alert.country || 'Global'}</td><td>{alert.propertyType || 'Any property'}</td><td><select className={`status-select status-${alert.status}`} value={alert.status} onChange={(event) => onUpdate(alert.id, event.target.value)}>{statusOptions.alerts.map((status) => <option key={status}>{status}</option>)}</select></td><td>{new Date(alert.createdAt).toLocaleDateString()}</td></tr>)}</tbody></table></div>
  </section>
}

function Analytics({ analytics }) {
  const eventNames = ['property_view', 'contact_submit', 'viewing_request', 'alert_create']
  const counts = eventNames.map((name) => ({ name, count: analytics.filter((event) => event.name === name).length }))
  return <section className="dashboard-panel dashboard-panel-full">
    <div className="dashboard-panel-heading"><div><h2>Platform analytics</h2><p>Understand engagement across the property journey.</p></div></div>
    <div className="dashboard-analytics">{counts.map((item) => <article key={item.name}><span>{item.name.replaceAll('_', ' ')}</span><strong>{item.count}</strong><div><i style={{ width: `${Math.max(10, item.count / Math.max(1, ...counts.map((entry) => entry.count)) * 100)}%` }}/></div></article>)}</div>
  </section>
}

function Settings({ user, onSave }) {
  const [name, setName] = useState(user.name)
  const [email, setEmail] = useState(user.email)
  const [saved, setSaved] = useState(false)

  async function submit(event) {
    event.preventDefault()
    await onSave({ name, email })
    setSaved(true)
  }

  return <section className="dashboard-panel dashboard-panel-full">
    <div className="dashboard-panel-heading"><div><h2>Workspace settings</h2><p>Administrator profile and platform controls.</p></div></div>
    <form className="dashboard-settings" onSubmit={submit}><label>Administrator name<input value={name} onChange={(event) => setName(event.target.value)} required/></label><label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required/></label><label>Default currency<select defaultValue="USD"><option>USD</option><option>EUR</option><option>GBP</option></select></label><label>Time zone<select defaultValue="Europe/London"><option>Europe/London</option><option>Asia/Dubai</option><option>America/New_York</option></select></label><button className="button button-dark">{saved ? 'Settings saved' : 'Save settings'}</button></form>
  </section>
}

export function AdminDashboard() {
  const { user, authLoading, signOut, updateProfile } = useApp()
  const [tab, setTab] = useState('overview')
  const [menuOpen, setMenuOpen] = useState(false)
  const [data, setData] = useState({ overview: {}, leads: [], viewings: [], properties: [], agents: [], alerts: [], analytics: [] })
  const [loading, setLoading] = useState(true)

  async function fetchData() {
    const [overview, leads, viewings, properties, agents, alerts, analytics] = await Promise.all([
      platformApi.admin.overview(),
      platformApi.admin.leads(),
      platformApi.admin.viewings(),
      platformApi.properties.list(),
      platformApi.agents.list(),
      platformApi.admin.alerts(),
      platformApi.admin.analytics(),
    ])
    return { overview, leads, viewings, properties, agents, alerts, analytics }
  }

  async function load() {
    setLoading(true)
    setData(await fetchData())
    setLoading(false)
  }

  useEffect(() => {
    if (user?.role !== 'admin') return undefined
    let active = true
    fetchData().then((nextData) => {
      if (active) {
        setData(nextData)
        setLoading(false)
      }
    })
    return () => { active = false }
  }, [user])

  if (authLoading) return <main className="dashboard-loading">Loading secure workspace...</main>
  if (!user) return <AdminLogin/>
  if (user.role !== 'admin') return <main className="dashboard-denied"><ShieldCheck/><h1>Administrator access required</h1><p>This account is not authorized to open the operations portal.</p><button className="button button-dark" onClick={signOut}>Sign out</button></main>

  async function updateLead(id, status) {
    await platformApi.admin.updateLead(id, status)
    await load()
  }
  async function updateViewing(id, status) {
    await platformApi.admin.updateViewing(id, status)
    await load()
  }
  async function updateAlert(id, status) {
    await platformApi.admin.updateAlert(id, status)
    await load()
  }
  async function saveProperty(payload) {
    if (payload.id && data.properties.some((item) => item.id === payload.id)) {
      await platformApi.properties.update(payload.id, payload)
    } else {
      await platformApi.properties.create(payload)
    }
    await load()
  }
  async function removeProperty(id) {
    await platformApi.properties.remove(id)
    await load()
  }
  async function updateAgent(id, changes) {
    await platformApi.agents.update(id, changes)
    await load()
  }

  const activeTab = tabs.find(([id]) => id === tab)
  return <main className="admin-dashboard">
    <aside className={menuOpen ? 'dashboard-sidebar open' : 'dashboard-sidebar'}>
      <div className="dashboard-brand"><span>M</span><div><strong>MERIDIAN</strong><small>OPERATIONS</small></div></div>
      <nav id="admin-sidebar-navigation">{tabs.map(([id, label, Icon]) => <button key={id} className={tab === id ? 'active' : ''} onClick={() => { setTab(id); setMenuOpen(false) }}><Icon/><span>{label}</span></button>)}</nav>
      <div className="dashboard-sidebar-user"><CircleUserRound/><div><strong>{user.name}</strong><small>Administrator</small></div><button onClick={signOut} aria-label="Sign out"><LogOut/></button></div>
    </aside>
    <section className="dashboard-main">
      <header className="dashboard-topbar"><button className="dashboard-menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle dashboard menu" aria-expanded={menuOpen} aria-controls="admin-sidebar-navigation">{menuOpen ? <X/> : <Menu/>}</button><div><span>{activeTab?.[1]}</span><small>Meridian Global Estates</small></div><button className="dashboard-profile"><CircleUserRound/><span>{user.name}</span><ChevronDown/></button></header>
      <div className="dashboard-content">
        {loading ? <div className="dashboard-loading">Loading workspace...</div> : <>
          {tab === 'overview' && <Overview data={data}/>}
          {tab === 'leads' && <LeadTable leads={data.leads} onUpdate={updateLead}/>}
          {tab === 'viewings' && <ViewingTable viewings={data.viewings} properties={data.properties} onUpdate={updateViewing}/>}
          {tab === 'properties' && <PropertyTable properties={data.properties} onSave={saveProperty} onRemove={removeProperty}/>}
          {tab === 'agents' && <AgentTable agents={data.agents} onUpdate={updateAgent}/>}
          {tab === 'alerts' && <AlertTable alerts={data.alerts} onUpdate={updateAlert}/>}
          {tab === 'analytics' && <Analytics analytics={data.analytics}/>}
          {tab === 'settings' && <Settings user={user} onSave={updateProfile}/>}
        </>}
      </div>
    </section>
  </main>
}
