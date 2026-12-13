import { useEffect, useState } from 'react'
import { Bell, CalendarDays, Heart, LayoutDashboard, LogOut, Menu, Settings, UserRound, X } from 'lucide-react'
import { Navigate } from 'react-router-dom'
import { useApp } from '../context/useApp'
import { platformApi } from '../services/platform'

function ClientStat({ icon: Icon, label, value }) {
  return <article className="client-stat"><span><Icon/></span><div><small>{label}</small><strong>{value}</strong></div></article>
}

export function ClientDashboard() {
  const { user, authLoading, signOut, updateProfile, changePassword } = useApp()
  const [tab, setTab] = useState('overview')
  const [menuOpen, setMenuOpen] = useState(false)
  const [data, setData] = useState({ favorites: [], inquiries: [], viewings: [], alerts: [] })
  const [profileSaved, setProfileSaved] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [passwordSaved, setPasswordSaved] = useState(false)

  useEffect(() => {
    if (!user || user.role !== 'buyer') return
    platformApi.client.overview(user.id).then(setData)
  }, [user])

  if (authLoading) return <main className="dashboard-loading">Loading your private workspace...</main>
  if (!user) return <Navigate to="/sign-in" replace/>
  if (user.role === 'admin') return <Navigate to="/admin" replace/>

  async function saveProfile(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    await updateProfile({
      name: String(form.get('name') || '').trim(),
      email: String(form.get('email') || '').trim(),
      phone: String(form.get('phone') || '').trim(),
    })
    setProfileSaved(true)
  }

  async function savePassword(event) {
    event.preventDefault()
    setPasswordError('')
    setPasswordSaved(false)
    const form = new FormData(event.currentTarget)
    const currentPassword = String(form.get('currentPassword') || '')
    const newPassword = String(form.get('newPassword') || '')
    const confirmPassword = String(form.get('confirmPassword') || '')
    if (newPassword.length < 10) {
      setPasswordError('Use at least 10 characters for the new password.')
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('The new password and confirmation do not match.')
      return
    }
    try {
      await changePassword(currentPassword, newPassword)
      event.currentTarget.reset()
      setPasswordSaved(true)
    } catch (error) {
      setPasswordError(error instanceof Error ? error.message : 'Password change failed.')
    }
  }

  function selectTab(nextTab) {
    setTab(nextTab)
    setMenuOpen(false)
  }

  return <main className="client-dashboard">
    <aside className={menuOpen ? 'client-sidebar open' : 'client-sidebar'}>
      <div className="dashboard-brand"><span>M</span><div><strong>MERIDIAN</strong><small>PRIVATE CLIENT</small></div></div>
      <nav id="client-sidebar-navigation">
        <button className={tab === 'overview' ? 'active' : ''} onClick={() => selectTab('overview')}><LayoutDashboard/>Overview</button>
        <button className={tab === 'saved' ? 'active' : ''} onClick={() => selectTab('saved')}><Heart/>Saved homes</button>
        <button className={tab === 'viewings' ? 'active' : ''} onClick={() => selectTab('viewings')}><CalendarDays/>Viewings</button>
        <button className={tab === 'alerts' ? 'active' : ''} onClick={() => selectTab('alerts')}><Bell/>Alerts</button>
        <button className={tab === 'profile' ? 'active' : ''} onClick={() => selectTab('profile')}><Settings/>Profile</button>
      </nav>
      <button className="client-signout" onClick={signOut}><LogOut/>Sign out</button>
    </aside>
    <section className="client-main">
      <header className="client-topbar"><button className="client-menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle client menu" aria-expanded={menuOpen} aria-controls="client-sidebar-navigation">{menuOpen ? <X/> : <Menu/>}</button><div><p>PRIVATE CLIENT PORTAL</p><h1>Welcome back, {user.name.split(' ')[0]}.</h1></div><span><UserRound/> {user.email}</span></header>
      <div className="client-content">
        {tab === 'overview' && <>
          <div className="client-stats"><ClientStat icon={Heart} label="Saved homes" value={data.favorites.length}/><ClientStat icon={CalendarDays} label="Viewing requests" value={data.viewings.length}/><ClientStat icon={Bell} label="Property alerts" value={data.alerts.length}/></div>
          <section className="client-panel"><div className="client-panel-heading"><div><h2>Your private shortlist</h2><p>Homes selected for your next conversation.</p></div></div><div className="client-property-grid">{data.favorites.map((property) => <article key={property.id}><img src={property.image} alt={property.title}/><div><small>{property.location.city}</small><h3>{property.title}</h3><p>${Number(property.basePriceUsd || property.price).toLocaleString()}</p></div></article>)}</div></section>
        </>}
        {tab === 'saved' && <section className="client-panel"><div className="client-panel-heading"><div><h2>Saved homes</h2><p>Keep every considered residence together.</p></div></div><div className="client-property-grid">{data.favorites.map((property) => <article key={property.id}><img src={property.image} alt={property.title}/><div><small>{property.location.city}</small><h3>{property.title}</h3><p>${Number(property.basePriceUsd || property.price).toLocaleString()}</p></div></article>)}</div></section>}
        {tab === 'viewings' && <section className="client-panel"><div className="client-panel-heading"><div><h2>Your viewing requests</h2><p>Upcoming and previous private appointments.</p></div></div>{data.viewings.length ? <div className="dashboard-table"><table><thead><tr><th>Property</th><th>Date</th><th>Status</th></tr></thead><tbody>{data.viewings.map((viewing) => <tr key={viewing.id}><td>{viewing.propertyId}</td><td>{viewing.date}</td><td>{viewing.status}</td></tr>)}</tbody></table></div> : <div className="client-empty">No viewing requests have been added to this account yet.</div>}</section>}
        {tab === 'alerts' && <section className="client-panel"><div className="client-panel-heading"><div><h2>Property alerts</h2><p>Search criteria that keep you informed.</p></div></div>{data.alerts.length ? <div className="dashboard-table"><table><thead><tr><th>Location</th><th>Type</th><th>Status</th></tr></thead><tbody>{data.alerts.map((alert) => <tr key={alert.id}><td>{alert.city || alert.country || 'Any location'}</td><td>{alert.propertyType || 'Any property'}</td><td>{alert.status}</td></tr>)}</tbody></table></div> : <div className="client-empty">No property alerts have been created for this account yet.</div>}</section>}
        {tab === 'profile' && <section className="client-panel"><div className="client-panel-heading"><div><h2>Private profile</h2><p>Details used for appointments and communications.</p></div></div><div className="client-profile-grid"><form className="client-profile" onSubmit={saveProfile}><h3>Contact details</h3><label>Full name<input name="name" defaultValue={user.name} required/></label><label>Email address<input name="email" type="email" defaultValue={user.email} required/></label><label>Phone number<input name="phone" defaultValue={user.phone || ''}/></label><button className="button button-dark">{profileSaved ? 'Profile saved' : 'Save profile'}</button></form><form className="client-profile" onSubmit={savePassword}><h3>Change password</h3>{passwordError && <p className="dashboard-error" role="alert">{passwordError}</p>}<label>Current password<input name="currentPassword" type="password" autoComplete="current-password" required/></label><label>New password<input name="newPassword" type="password" autoComplete="new-password" minLength={10} required/></label><label>Confirm new password<input name="confirmPassword" type="password" autoComplete="new-password" minLength={10} required/></label><button className="button button-outline">{passwordSaved ? 'Password changed' : 'Change password'}</button></form></div></section>}
      </div>
    </section>
  </main>
}
