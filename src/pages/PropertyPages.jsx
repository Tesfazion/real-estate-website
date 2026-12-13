import { useEffect, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { CircleMarker, MapContainer, Popup, TileLayer } from 'react-leaflet'
import { ArrowRight, Bath, BedDouble, Check, ChevronLeft, ChevronRight, HeartHandshake, MapPin, Maximize, Share2, SlidersHorizontal, X } from 'lucide-react'
import agents from '../data/agents.json'
import { useApp } from '../context/useApp'
import { PageIntro, PropertyGrid, SectionTitle } from '../components/Shared'
import { formatPrice } from '../utils/format'
import destinations from '../data/destinations.json'
import testimonials from '../data/testimonials.json'
import { api } from '../services/api'
import { useProperties } from '../hooks/useProperties'

const heroImage = 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=2200&q=90'

export function Home() {
  const properties = useProperties()
  const [query, setQuery] = useState('')
  const [testimonial, setTestimonial] = useState(0)
  const navigate = useNavigate()
  const featured = properties.filter(item => item.featured).slice(0, 6)
  useEffect(() => {
    const timer = window.setInterval(() => setTestimonial((value) => (value + 1) % testimonials.length), 6000)
    return () => window.clearInterval(timer)
  }, [])
  return <>
    <section className="hero" style={{ backgroundImage: `url(${heroImage})` }}>
      <div className="container hero-content"><p className="eyebrow">A global collection of extraordinary homes</p><h1>Find your place<br/>in the world.</h1><p className="hero-copy">Distinctive homes. Thoughtful guidance.<br/>A more personal way to move.</p>
        <form className="hero-search" onSubmit={(event) => { event.preventDefault(); navigate(`/properties?city=${encodeURIComponent(query)}`) }}>
          <label htmlFor="hero-location">Where would you like to live?</label><div><MapPin size={18}/><input id="hero-location" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="City, neighborhood or country"/><button className="button button-dark">Explore homes <ArrowRight size={16}/></button></div>
        </form>
        <div className="hero-footnote"><span>01 — Curated around you</span><span>02 — Connected worldwide</span><span>03 — Here for every step</span></div>
      </div>
      <span className="hero-index">01 / 04</span>
    </section>
    <section className="section container"><SectionTitle eyebrow="01 / FEATURED RESIDENCES" title="Homes with a point of view" copy="From a quiet coastal retreat to a home above the city, discover properties selected for more than their address." link="View all properties" to="/properties"/><PropertyGrid items={featured}/></section>
    <section className="destinations-preview"><div className="container"><SectionTitle eyebrow="02 / DESTINATIONS" title="Exceptional places to call home" link="Explore destinations" to="/destinations"/><div className="destination-cards">{destinations.map((destination, i) => <Link className={`destination-card destination-card-${i}`} to={`/properties?city=${destination.name}`} key={destination.name} style={{ backgroundImage: `url(${destination.image})` }}><span>{destination.country}</span><strong>{destination.name}</strong><small>{destination.count} listings</small><ArrowRight size={19}/></Link>)}</div></div></section>
    <section className="split-feature container"><div className="split-copy"><p className="eyebrow">The Meridian difference</p><h2>Good advice begins<br/>with good listening.</h2><p>Real estate is personal. So is the way we work. Our independent advisors bring deep local knowledge and a global perspective to every conversation.</p><Link className="button button-outline" to="/about">Get to know us <ArrowRight size={16}/></Link></div><img src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=85" alt="Warm, thoughtfully designed interior" loading="lazy"/></section>
    <section className="stats-band"><div className="container stats"><div><strong>8</strong><span>International markets</span></div><div><strong>1,200+</strong><span>Exceptional homes</span></div><div><strong>8,500+</strong><span>Advised clients</span></div><div><strong>15</strong><span>Years of perspective</span></div></div></section>
    <section className="section container meridian-services"><SectionTitle eyebrow="03 / WHY MERIDIAN" title="Global reach, close attention."/><div className="meridian-list">{[
      ['A connected global network','Our advisors share local knowledge across eight principal markets.'],
      ['Verified, considered listings','Every home is reviewed for documentation, presentation and fit.'],
      ['Legal and financial guidance','Trusted specialists help you understand each step and obligation.'],
      ['Multilingual private service','Work in the language and rhythm that suit you best.'],
      ['Investment perspective','Clear market context supports a well-informed purchase.'],
      ['Support after completion','Our relationship continues through move-in and after-sale care.'],
    ].map(([title,copy],i)=><article key={title}><span>0{i+1}</span><HeartHandshake/><h3>{title}</h3><p>{copy}</p></article>)}</div></section>
    <section className="process-section"><div className="container"><SectionTitle eyebrow="04 / HOW IT WORKS" title="From consideration to keys."/><div className="process-list">{[
      ['Search','Share your brief and explore a focused collection of homes.'],
      ['Visit','Meet an advisor and understand the property, neighborhood and detail.'],
      ['Move in','Complete with clarity, supported by legal, financial and relocation guidance.'],
    ].map(([title,copy],i)=><article key={title}><strong>0{i+1}</strong><h3>{title}</h3><p>{copy}</p></article>)}</div></div></section>
    <section className="testimonial-section container"><p className="eyebrow">05 / CLIENT PERSPECTIVES</p><blockquote>“{testimonials[testimonial].quote}”</blockquote><div className="testimonial-author"><span>{testimonials[testimonial].name}</span><small>{testimonials[testimonial].role}</small></div><div className="testimonial-controls">{testimonials.map((item,i)=><button key={item.name} onClick={()=>setTestimonial(i)} aria-label={`Show review ${i+1}`} className={i===testimonial?'active':''}/>)}</div></section>
    <section className="home-cta"><div className="container"><div><p className="eyebrow">YOUR NEXT ADDRESS</p><h2>Begin with a conversation.</h2></div><Link className="button button-dark" to="/contact">Speak to an advisor <ArrowRight size={16}/></Link></div></section>
  </>
}

function ListingMap({ items }) {
  return <div className="listing-map"><MapContainer center={[25.2, 15]} zoom={2} scrollWheelZoom={false} minZoom={2} maxBounds={[[-60,-180],[80,180]]}><TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/>{items.map(item => <CircleMarker key={item.id} center={[item.location.lat,item.location.lng]} radius={8} pathOptions={{ color: '#ffffff', weight: 2, fillColor: '#263d38', fillOpacity: 1 }}><Popup><strong>{item.title}</strong><br/>{item.location.city}<br/>{formatPrice(item.basePriceUsd || item.price,'USD')}</Popup></CircleMarker>)}</MapContainer></div>
}

export function Properties() {
  const properties = useProperties()
  const [params, setParams] = useSearchParams()
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState(params.get('view') || 'grid')
  const [page, setPage] = useState(1)
  const filters = {
    keyword: params.get('keyword') || '', country: params.get('country') || '', city: params.get('city') || '',
    status: params.get('status') || '', type: params.get('type') || '', min: params.get('min') || '',
    max: params.get('max') || '', beds: params.get('beds') || '', baths: params.get('baths') || '',
    size: params.get('size') || '', feature: params.get('feature') || '', sort: params.get('sort') || 'recommended',
  }
  const [mapOpen, setMapOpen] = useState(false)
  const [mobileFilters, setMobileFilters] = useState(false)
  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 350)
    return () => window.clearTimeout(timer)
  }, [params])
  let filtered = properties.filter(p =>
    (!filters.keyword || `${p.title} ${p.location.city} ${p.location.neighborhood}`.toLowerCase().includes(filters.keyword.toLowerCase())) &&
    (!filters.country || p.location.country === filters.country) &&
    (!filters.city || p.location.city === filters.city) &&
    (!filters.status || p.status === filters.status) &&
    (!filters.type || p.type === filters.type) &&
    (!filters.min || (p.basePriceUsd || p.price) >= Number(filters.min)) &&
    (!filters.max || (p.basePriceUsd || p.price) <= Number(filters.max)) &&
    (!filters.beds || p.bedrooms >= Number(filters.beds)) &&
    (!filters.baths || p.bathrooms >= Number(filters.baths)) &&
    (!filters.size || p.area >= Number(filters.size)) &&
    (!filters.feature || p.features.join(' ').toLowerCase().includes(filters.feature.toLowerCase()))
  )
  if (filters.sort === 'newest') filtered = [...filtered].sort((a,b)=>String(b.createdAt||'').localeCompare(String(a.createdAt||'')))
  if (filters.sort === 'price-low') filtered = [...filtered].sort((a,b)=>(a.basePriceUsd || a.price)-(b.basePriceUsd || b.price))
  if (filters.sort === 'price-high') filtered = [...filtered].sort((a,b)=>(b.basePriceUsd || b.price)-(a.basePriceUsd || a.price))
  if (filters.sort === 'size') filtered = [...filtered].sort((a,b)=>b.area-a.area)
  const pageSize = 9
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize)
  const update = (key, value) => {
    setLoading(true)
    const next = { ...filters, [key]: value }
    const query = Object.fromEntries(Object.entries(next).filter(([, v]) => v))
    setParams(query, { replace: true })
    setPage(1)
  }
  return <>
    <PageIntro eyebrow="The collection" title="Find a home that feels like yours." copy="A carefully curated selection of exceptional homes across the world’s most desirable destinations."/>
    <main className="container listing-page"><div className="listing-heading"><div><p className="eyebrow">MERIDIAN PROPERTY COLLECTION</p><h2>Homes for every horizon</h2></div><button className="button button-outline map-toggle" onClick={() => setMapOpen(!mapOpen)}>{mapOpen ? 'Hide map' : 'Show map'} <MapPin size={16}/></button><button className="button button-outline filter-toggle" onClick={() => setMobileFilters(!mobileFilters)}><SlidersHorizontal size={16}/> Filters</button></div>
      <div className={`filters ${mobileFilters ? 'filters-open' : ''}`}>
        <input aria-label="Keyword" value={filters.keyword} onChange={e => update('keyword',e.target.value)} placeholder="Keyword"/>
        <select aria-label="Country" value={filters.country} onChange={e => update('country',e.target.value)}><option value="">All countries</option>{[...new Set(properties.map(p=>p.location.country))].sort().map(x=> <option key={x}>{x}</option>)}</select>
        <select aria-label="City" value={filters.city} onChange={e => update('city',e.target.value)}><option value="">All cities</option>{[...new Set(properties.map(p=>p.location.city))].sort().map(x=> <option key={x}>{x}</option>)}</select>
        <select aria-label="Listing status" value={filters.status} onChange={e => update('status',e.target.value)}><option value="">Buy or rent</option><option>For Sale</option><option>For Rent</option></select>
        <select aria-label="Property type" value={filters.type} onChange={e => update('type',e.target.value)}><option value="">All property types</option>{[...new Set(properties.map(p=>p.type))].sort().map(x => <option key={x}>{x}</option>)}</select>
        <input aria-label="Minimum price" type="number" value={filters.min} onChange={e=>update('min',e.target.value)} placeholder="Min USD"/>
        <input aria-label="Maximum price" type="number" value={filters.max} onChange={e=>update('max',e.target.value)} placeholder="Max USD"/>
        <select aria-label="Bedrooms" value={filters.beds} onChange={e=>update('beds',e.target.value)}><option value="">Bedrooms</option>{[1,2,3,4,5].map(x=><option value={x} key={x}>{x}+ beds</option>)}</select>
        <select aria-label="Bathrooms" value={filters.baths} onChange={e=>update('baths',e.target.value)}><option value="">Bathrooms</option>{[1,2,3,4,5].map(x=><option value={x} key={x}>{x}+ baths</option>)}</select>
        <select aria-label="Minimum size" value={filters.size} onChange={e=>update('size',e.target.value)}><option value="">Any size</option>{[100,150,200,300,500].map(x=><option value={x} key={x}>{x}+ m²</option>)}</select>
        <select aria-label="Feature" value={filters.feature} onChange={e=>update('feature',e.target.value)}><option value="">Features</option>{['Pool','Gym','Parking','Sea View','Garden','Furnished','Security'].map(x=><option key={x}>{x}</option>)}</select>
        <button className="clear-filters" onClick={() => { setLoading(true); setParams({}); setPage(1) }}>Reset filters</button>
      </div>
      <div className="results-row"><span><strong>{filtered.length}</strong> homes to explore</span><div className="listing-controls"><select aria-label="Sort properties" value={filters.sort} onChange={e=>update('sort',e.target.value)}><option value="recommended">Recommended</option><option value="newest">Newest</option><option value="price-low">Price low to high</option><option value="price-high">Price high to low</option><option value="size">Largest size</option></select><button className={view==='grid'?'active':''} onClick={()=>setView('grid')} aria-label="Grid view">Grid</button><button className={view==='list'?'active':''} onClick={()=>setView('list')} aria-label="List view">List</button></div></div>
      {mapOpen && <ListingMap items={filtered}/>}
      {loading ? <div className="property-grid skeleton-grid">{[1,2,3,4,5,6].map(x=><div className="property-skeleton" key={x}/>)}</div> : <div className={view==='list'?'property-grid property-list-view':'property-grid'}><PropertyGrid items={visible}/></div>}
      {filtered.length>0 && <div className="pagination">{Array.from({length:totalPages},(_,i)=><button key={i} onClick={()=>{setPage(i+1);window.scrollTo({top:0,behavior:'smooth'})}} className={page===i+1?'active':''}>{i+1}</button>)}</div>}
    </main>
  </>
}

export function PropertyDetail() {
  const properties = useProperties()
  const { id } = useParams()
  const { favorites, toggleFavorite, compare, toggleCompare, currency, notify } = useApp()
  const property = properties.find(p => p.id === id)
  const [image, setImage] = useState(0)
  const [downPayment, setDownPayment] = useState(20)
  const [interestRate, setInterestRate] = useState(4.5)
  const [years, setYears] = useState(20)
  const [lightbox, setLightbox] = useState(false)
  const [floorPlan, setFloorPlan] = useState(false)
  const [formErrors, setFormErrors] = useState({})
  useEffect(() => {
    if (!lightbox && !floorPlan) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') {
        setLightbox(false)
        setFloorPlan(false)
      }
      if (lightbox && event.key === 'ArrowLeft') setImage((value)=>(value+property?.images.length-1)%property?.images.length)
      if (lightbox && event.key === 'ArrowRight') setImage((value)=>(value+1)%property?.images.length)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightbox, floorPlan, property])
  if (!property) return <PageIntro eyebrow="Property not found" title="This home has moved on." copy="Explore our current collection to find your next place."/>
  const agent = agents.find(a => a.id === property.agentId)
  const principal = (property.basePriceUsd || property.price) * (1 - downPayment / 100)
  const monthlyRate = interestRate / 100 / 12
  const payments = years * 12
  const monthlyPayment = monthlyRate
    ? principal * (monthlyRate * Math.pow(1 + monthlyRate, payments)) / (Math.pow(1 + monthlyRate, payments) - 1)
    : principal / payments
  const title = `${property.title} | Meridian Global Estates`
  const description = `${property.location.neighborhood}, ${property.location.city}: ${property.bedrooms}-bedroom ${property.type.toLowerCase()} with ${property.area} m². Concept listing; verify details before use.`
  const canonical = `${window.location.origin}/properties/${encodeURIComponent(property.id)}`
  const propertySchema = {
    '@context': 'https://schema.org',
    '@type': 'Residence',
    name: property.title,
    description: property.description,
    address: {
      '@type': 'PostalAddress',
      addressLocality: property.location.city,
      addressCountry: property.location.country,
    },
    numberOfRooms: property.bedrooms,
    floorSize: { '@type': 'QuantitativeValue', value: property.area, unitCode: 'MTK' },
  }
  return <>
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description}/>
      <link rel="canonical" href={canonical}/>
      <meta property="og:title" content={title}/>
      <meta property="og:description" content={description}/>
      <meta property="og:image" content={property.image}/>
      <script type="application/ld+json">{JSON.stringify(propertySchema)}</script>
    </Helmet>
    <main className="container detail-page">
    <div className="breadcrumbs"><Link to="/">Home</Link><ChevronRight size={14}/><Link to="/properties">Properties</Link><ChevronRight size={14}/><span>{property.location.city}</span></div>
    <div className="detail-title"><div><p className="eyebrow">{property.location.neighborhood} · {property.location.city}, {property.location.country}</p><h1>{property.title}</h1><p>{property.type} <span>·</span> {property.status}</p></div><div className="detail-actions"><div className="detail-price">{formatPrice(property.basePriceUsd || property.price,currency)}{property.status === 'For Rent' && <small> / month</small>}</div><button className="icon-action" onClick={async()=>{try{if(navigator.share){await navigator.share({title:property.title,url:window.location.href});notify('Property link shared')}else if(navigator.clipboard){await navigator.clipboard.writeText(window.location.href);notify('Property link copied')}else{window.prompt('Copy this property link',window.location.href)}}catch(error){if(error?.name!== 'AbortError') notify('Unable to share this property link')}}} aria-label="Share property"><Share2 size={17}/></button></div></div>
    <div className="gallery"><button className="gallery-main" onClick={()=>setLightbox(true)} aria-label="Open full-screen gallery"><img src={property.images[image]} alt={`Concept property image for ${property.title}`}/></button><button className="gallery-prev" aria-label="Previous image" onClick={() => setImage((image+property.images.length-1)%property.images.length)}><ChevronLeft/></button><button className="gallery-next" aria-label="Next image" onClick={() => setImage((image+1)%property.images.length)}><ChevronRight/></button><span>{image+1} / {property.images.length}</span></div>
    <div className="detail-columns"><div><div className="detail-facts"><span><BedDouble/>{property.bedrooms} Bedrooms</span><span><Bath/>{property.bathrooms} Bathrooms</span><span><Maximize/>{property.area} m²</span><span><Check/>{property.yearBuilt || 2021} Built</span></div><div className="detail-section"><p className="eyebrow">THE PROPERTY</p><h2>Made for living well.</h2><p>{property.description}</p></div><div className="detail-section"><p className="eyebrow">CONSIDERED DETAILS</p><div className="feature-list">{property.features.map(item => <span key={item}><Check size={16}/>{item}</span>)}</div></div><div className="detail-section"><p className="eyebrow">THE NEIGHBORHOOD</p><h2>{property.location.neighborhood}, {property.location.city}</h2><p>Discover a distinctive destination with a strong sense of place, thoughtful amenities and easy connections to the best of the city.</p><div className="nearby-list">{[
      ['International school','8 min'],
      ['Metro or main rail','12 min'],
      ['Daily market and shops','4 min'],
      ['Beach or green space','15 min'],
    ].map(([name,time])=><div key={name}><MapPin size={15}/><span>{name}</span><strong>{time}</strong></div>)}</div></div><div className="detail-map"><MapContainer center={[property.location.lat,property.location.lng]} zoom={12} scrollWheelZoom={false}><TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap"/><CircleMarker center={[property.location.lat,property.location.lng]} radius={9} pathOptions={{color:'#FFFFFF',weight:2,fillColor:'#FF5B35',fillOpacity:1}}/></MapContainer></div><div className="floor-plan"><p className="eyebrow">FLOOR PLAN</p><div><span>Residence layout</span><button className="button button-outline" onClick={()=>setFloorPlan(true)}>View layout</button></div></div></div>
      <aside className="advisor-card"><p className="eyebrow">YOUR PROPERTY ADVISOR</p>{agent && <><img src={agent.image} alt={`Concept profile portrait for ${agent.name}`}/><h3>{agent.name}</h3><span>{agent.role}</span><a href={`tel:${agent.phone.replaceAll(' ','')}`} className="advisor-phone">{agent.phone}</a><a href={`https://wa.me/${agent.phone.replace(/[^0-9]/g,'')}`} target="_blank" rel="noreferrer" className="text-link">WhatsApp <ArrowRight size={14}/></a></>}<button className="button button-outline full-button" onClick={()=>toggleFavorite(property.id)}>{favorites.includes(property.id)?'Saved to your favorites':'Save this property'}</button><button className="text-link compare-detail" onClick={()=>toggleCompare(property.id)}>{compare.includes(property.id)?'Remove from compare':'Add to compare'}</button><form className="viewing-form" onSubmit={async (event)=>{
        event.preventDefault(); const data=new FormData(event.currentTarget); const errors={}
        if(!String(data.get('name')).trim()) errors.name='Please enter your name'
        if(!/^\S+@\S+\.\S+$/.test(String(data.get('email')))) errors.email='Enter a valid email'
        if(!String(data.get('date'))) errors.date='Choose a preferred date'
        setFormErrors(errors)
        if(!Object.keys(errors).length){
          try{
            await api.createViewing({
              name:String(data.get('name')),
              email:String(data.get('email')),
              date:String(data.get('date')),
              message:String(data.get('message')),
              propertyId:property.id,
              consent:true,
            })
            event.currentTarget.reset()
            notify('Viewing request sent. Our advisor will be in touch.')
          }catch(error){
            notify(error.message)
          }
        }
      }} noValidate><label>Name<input name="name" aria-invalid={!!formErrors.name}/>{formErrors.name&&<small>{formErrors.name}</small>}</label><label>Email<input name="email" type="email" aria-invalid={!!formErrors.email}/>{formErrors.email&&<small>{formErrors.email}</small>}</label><label>Preferred date<input name="date" type="date" aria-invalid={!!formErrors.date}/>{formErrors.date&&<small>{formErrors.date}</small>}</label><label>Message<textarea name="message" rows="3" defaultValue={`I would like to arrange a viewing of ${property.title}.`}/></label><button className="button button-dark full-button" type="submit">Request a viewing <ArrowRight size={15}/></button></form><div className="mortgage-card"><p className="eyebrow">MORTGAGE ESTIMATE</p><label>Down payment %<input type="number" min="0" max="90" value={downPayment} onChange={(e)=>setDownPayment(Number(e.target.value))}/></label><label>Interest rate %<input type="number" min="0" max="20" step="0.1" value={interestRate} onChange={(e)=>setInterestRate(Number(e.target.value))}/></label><label>Term (years)<input type="number" min="1" max="40" value={years} onChange={(e)=>setYears(Number(e.target.value))}/></label><strong>{formatPrice(monthlyPayment,currency)} / month</strong></div></aside>
    </div>
    <section className="similar-properties"><SectionTitle eyebrow="YOU MAY ALSO CONSIDER" title="Homes of similar character" link="View all properties" to="/properties"/><PropertyGrid items={properties.filter(item=>item.id!==property.id&&item.location.country===property.location.country).slice(0,3)}/></section>
    {lightbox&&<div className="lightbox" role="dialog" aria-modal="true" aria-label="Property image gallery" onClick={()=>setLightbox(false)}><button className="lightbox-close" aria-label="Close gallery" onClick={()=>setLightbox(false)}><X/></button><button className="lightbox-prev" aria-label="Previous image" onClick={(event)=>{event.stopPropagation();setImage((image+property.images.length-1)%property.images.length)}}><ChevronLeft/></button><img src={property.images[image]} alt={`Concept property image for ${property.title}`} onClick={(event)=>event.stopPropagation()}/><button className="lightbox-next" aria-label="Next image" onClick={(event)=>{event.stopPropagation();setImage((image+1)%property.images.length)}}><ChevronRight/></button><span>{image+1} / {property.images.length}</span></div>}
    {floorPlan&&<div className="floor-plan-modal" role="dialog" aria-modal="true" aria-label="Concept floor plan" onClick={()=>setFloorPlan(false)}><div className="floor-plan-dialog" onClick={(event)=>event.stopPropagation()}><button className="floor-plan-close" aria-label="Close floor plan" onClick={()=>setFloorPlan(false)}><X/></button><p className="eyebrow">CONCEPT FLOOR PLAN</p><h2>Residence layout</h2><svg viewBox="0 0 700 430" role="img" aria-label={`Illustrative floor plan for ${property.title}`}><rect x="20" y="20" width="660" height="390" fill="none" stroke="currentColor" strokeWidth="3"/><rect x="40" y="40" width="300" height="170" fill="none" stroke="currentColor" strokeWidth="2"/><rect x="360" y="40" width="300" height="170" fill="none" stroke="currentColor" strokeWidth="2"/><rect x="40" y="230" width="210" height="160" fill="none" stroke="currentColor" strokeWidth="2"/><rect x="270" y="230" width="170" height="160" fill="none" stroke="currentColor" strokeWidth="2"/><rect x="460" y="230" width="200" height="160" fill="none" stroke="currentColor" strokeWidth="2"/><text x="190" y="130" textAnchor="middle">Living & dining</text><text x="510" y="130" textAnchor="middle">Primary suite</text><text x="145" y="315" textAnchor="middle">Kitchen</text><text x="355" y="315" textAnchor="middle">Bedroom</text><text x="560" y="315" textAnchor="middle">Terrace</text></svg><p>This illustrative plan shows room relationships only. Confirm dimensions, boundaries and specifications with the complete listing.</p></div></div>}
    </main>
  </>
}
