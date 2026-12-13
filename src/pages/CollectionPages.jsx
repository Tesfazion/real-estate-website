import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Scale, Trash2 } from 'lucide-react'
import { useApp } from '../context/useApp'
import { PageIntro, PropertyGrid } from '../components/Shared'
import { formatPrice } from '../utils/format'
import { useProperties } from '../hooks/useProperties'

export function Favorites() {
  const properties = useProperties()
  const { favorites } = useApp()
  const items = properties.filter(property => favorites.includes(property.id))
  return <><PageIntro eyebrow="Your personal collection" title="Saved for another look." copy="The homes that caught your eye, all in one place."/><main className="container section collection-page"><div className="collection-heading"><p>{items.length} {items.length === 1 ? 'home' : 'homes'} saved</p><Link className="text-link" to="/properties">Explore more homes <ArrowRight size={16}/></Link></div><PropertyGrid items={items}/></main></>
}

export function Compare() {
  const properties = useProperties()
  const { compare, toggleCompare, currency } = useApp()
  const items = properties.filter(property => compare.includes(property.id))
  if (!items.length) return <><PageIntro eyebrow="A clearer perspective" title="Compare your shortlist." copy="Bring up to three homes together and see what makes each one special."/><main className="container section empty-compare"><Scale size={34}/><h2>Your comparison starts here.</h2><p>Add a few homes to compare their details side by side.</p><Link className="button button-dark" to="/properties">Browse properties <ArrowRight size={16}/></Link></main></>
  const bestArea = items.length ? Math.max(...items.map(item=>item.area)) : 0
  const lowestPrice = items.length ? Math.min(...items.map(item=>item.basePriceUsd || item.price)) : 0
  return <><PageIntro eyebrow="A clearer perspective" title="Compare your shortlist." copy={`${items.length} of 3 homes selected`}/><main className="container section compare-page"><div className="compare-table"><div className="compare-label">Property</div>{items.map(item=><div className="compare-property" key={item.id}><img src={item.image} alt={item.title}/><button onClick={()=>toggleCompare(item.id)} aria-label="Remove from comparison"><Trash2 size={16}/></button><span>{item.location.city}, {item.location.country}</span><Link to={`/properties/${item.id}`}>{item.title}</Link></div>)}{['Price','Listing','Bedrooms','Bathrooms','Interior area','Property type'].map((label,i)=><div className="compare-row" key={label}><strong>{label}</strong>{items.map(item=>{const value=[formatPrice(item.basePriceUsd || item.price,currency),item.status,item.bedrooms,item.bathrooms,`${item.area} m²`,item.type][i]; const highlighted=(i===0&&(item.basePriceUsd || item.price)===lowestPrice)||(i===4&&item.area===bestArea); return <span className={highlighted?'best-value':''} key={item.id}>{value}{highlighted&&<small> Best value</small>}</span>})}</div>)}</div><div className="compare-more">{items.length<3 && <Link className="button button-outline" to="/properties">Add another property <ArrowRight size={15}/></Link>}<button className="text-link" onClick={()=>items.forEach(item=>toggleCompare(item.id))}>Clear comparison</button></div></main></>
}

export function NotFound() {
  return <main className="not-found"><p className="eyebrow">404 · PAGE NOT FOUND</p><h1>It looks like this<br/>address doesn’t exist.</h1><p>The page may have moved, or the link may be incorrect.</p><Link className="button button-dark" to="/">Return to the homepage <ArrowRight size={16}/></Link></main>
}

export function Privacy() {
  const { user, exportData, deleteAccount, notify } = useApp()
  const [busy, setBusy] = useState(false)

  async function exportAccountData() {
    if (!user) {
      notify('Sign in to export account data.')
      return
    }
    setBusy(true)
    try {
      const data = await exportData()
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `meridian-data-${user.id}.json`
      link.click()
      URL.revokeObjectURL(url)
      notify('Your Meridian data export is ready.')
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Unable to export your account data.')
    } finally {
      setBusy(false)
    }
  }

  async function removeAccountData() {
    if (!user) {
      notify('Sign in to delete account data.')
      return
    }
    if (!window.confirm('Delete your Meridian account and saved data? This cannot be undone.')) return
    setBusy(true)
    try {
      await deleteAccount()
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Unable to delete your account data.')
    } finally {
      setBusy(false)
    }
  }

  return <><PageIntro eyebrow="Legal" title="Privacy, handled carefully." copy="How this concept project treats information and browser preferences."/><main className="container section legal-page"><h2>Information we store</h2><p>Concept preferences such as currency, language, theme, favorites and comparison selections remain in local storage. Public inquiry and viewing submissions are sent to the separate Meridian API for demonstration purposes.</p><h2>Consent</h2><p>Contact and alert submissions require explicit consent. Users should review local privacy and retention policies before connecting a production CRM or database.</p><h2>Your privacy choices</h2>{user ? <div className="privacy-actions"><button className="button button-outline" onClick={exportAccountData} disabled={busy}>Export account data</button><button className="button button-dark" onClick={removeAccountData} disabled={busy}>Delete account data</button></div> : <p><Link className="text-link" to="/sign-in">Sign in</Link> to export or delete your account data.</p>}</main></>
}

export function Terms() {
  return <><PageIntro eyebrow="Legal" title="Terms for the Meridian concept." copy="Front-end concept with mock data and estimated prices."/><main className="container section legal-page"><h2>Concept use</h2><p>Listings, agents, addresses, testimonials and market figures are fictional demonstration content and must not be used for a transaction. This site is not an offer to sell or lease a property.</p><h2>Price and availability</h2><p>Currency conversions and mortgage estimates are indicative only. Verify live price, fees, availability, taxes and legal obligations before publication or purchase.</p><h2>Production verification</h2><p>Do not publish this concept to the public as a regulated real-estate service until inventory, ownership, advisor credentials, licenses, and transaction workflows have been verified.</p></main></>
}
