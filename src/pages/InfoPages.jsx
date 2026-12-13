import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, Building2, ChartNoAxesCombined, CheckCircle2, Gem, Globe2, KeyRound, TrendingUp } from 'lucide-react'
import destinations from '../data/destinations.json'
import services from '../data/services.json'
import faq from '../data/faq.json'
import team from '../data/team.json'
import { PageIntro, SectionTitle } from '../components/Shared'
import { useApp } from '../context/useApp'
import { MapContainer, TileLayer, CircleMarker } from 'react-leaflet'
import { api } from '../services/api'

const serviceIcons = { KeyRound, TrendingUp, Building2, Globe2, ChartNoAxesCombined, Gem }
const contactInterests = [
  'Buying a property',
  'Selling a property',
  'Renting a property',
  'Property management',
  'Global relocation',
  'Investment advisory',
  'Private client services',
  'Something else',
]
const serviceContactInterests = {
  'Buying a home': 'Buying a property',
  'Selling with confidence': 'Selling a property',
}

export function Destinations() {
  return <>
    <PageIntro eyebrow="The world, well considered" title="Local insight. Global perspective." copy="From the energy of a world capital to the calm of the coast, discover places we know by heart." image="https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=2000&q=85"/>
    <main className="container section"><div className="destination-grid">{destinations.map((d,i)=><Link className={`destination-tile dest-${i}`} to={`/properties?city=${encodeURIComponent(d.name)}`} key={d.name}><img src={d.image} alt={`${d.name}, ${d.country}`} loading="lazy"/><div><span>{d.country} · {d.count} properties</span><h2>{d.name}</h2><p>{d.tagline}</p><small>{d.description}</small><strong>{d.averagePricePerSqm} / m²</strong><ArrowUpRight size={20}/></div></Link>)}</div></main>
    <section className="callout container"><div><p className="eyebrow">YOUR NEXT CHAPTER</p><h2>Somewhere new begins<br/>with a conversation.</h2></div><Link className="button button-dark" to="/contact">Talk to a local advisor <ArrowRight size={16}/></Link></section>
  </>
}

export function Services() {
  return <>
    <PageIntro eyebrow="A more personal approach" title="Good guidance changes everything." copy="From the first conversation to long after the keys are yours, we bring care, clarity and expertise to every move." image="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1800&q=75"/>
    <main className="container section"><SectionTitle eyebrow="How we help" title="Expertise, with you in mind." copy="A complete suite of real estate services, shaped around your priorities."/><div className="service-grid">{services.map((service,i)=>{const ServiceIcon=serviceIcons[service.icon]||Globe2;const interest=serviceContactInterests[service.title]||service.title;return <article className="service-card" key={service.title}><div className="service-image"><img src={service.image} alt="" loading="lazy" decoding="async" width="720" height="430"/></div><span className="service-number">0{i+1}</span><div className="service-card-copy"><div className="service-symbol"><ServiceIcon/></div><h3>{service.title}</h3><p>{service.description}</p><Link className="service-discover" to={`/contact?interest=${encodeURIComponent(interest)}`}>Discuss this service <ArrowRight size={15}/></Link></div></article>})}</div></main>
    <section className="services-note"><div className="container services-note-inner"><p className="eyebrow">BEYOND THE ADDRESS</p><h2>One trusted partner.<br/>A world of possibility.</h2><p>Our network of legal, financial and relocation specialists helps make every detail feel considered.</p><Link className="button button-outline" to="/contact">Let’s discuss your plans <ArrowRight size={16}/></Link></div></section>
    <section className="container section faq-section"><SectionTitle eyebrow="A few good questions" title="Here when you need us."/><div className="faq-list">{faq.map((item,i)=><details key={item.question} open={i===0}><summary>{item.question}<span>+</span></summary><p>{item.answer}</p></details>)}</div></section>
  </>
}

export function About() {
  return <>
    <PageIntro eyebrow="Our point of view" title="The right home is about more than a place." copy="We believe finding a home is one of life’s most important journeys. It deserves time, perspective and a person who truly listens." image="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=2000&q=85"/>
    <main className="container about-story"><div className="story-image"><img src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85" alt="Sunlit home with thoughtful natural materials"/></div><div className="story-copy"><p className="eyebrow">A BETTER WAY TO MOVE</p><h2>Independent in spirit.<br/>Connected by design.</h2><p>Meridian Global Estates brings together local experts with an open, international outlook. We know the details that make a neighborhood feel like home, and we take the time to understand the details that matter to you.</p><p>Our advice is always personal, our perspective always considered. We are here to make the complex feel clear and the important feel possible.</p><Link to="/services" className="text-link">Explore how we help <ArrowRight size={16}/></Link></div></main>
    <section className="values-band"><div className="container value-grid"><div><span>01</span><h3>Listen first</h3><p>Your ambitions shape our advice. Always.</p></div><div><span>02</span><h3>Know the detail</h3><p>Local knowledge makes all the difference.</p></div><div><span>03</span><h3>Think beyond</h3><p>A global network, grounded in your needs.</p></div></div></section>
    <section className="container section"><SectionTitle eyebrow="The people behind Meridian" title="Good people. Great perspective." copy="A close-knit team with connections across the world."/><div className="team-grid">{team.map(person=><article className="team-card" key={person.id}><img src={person.image} alt={`Illustrative stock portrait for ${person.name}`} loading="lazy" decoding="async" width="600" height="750"/><p className="eyebrow">{person.role}</p><h3>{person.name}</h3><span>{person.markets.join(' · ')}</span></article>)}</div></section>
  </>
}

export function Contact() {
  const { notify } = useApp()
  const [sent, setSent] = useState(false)
  const [searchParams] = useSearchParams()
  const [interest, setInterest] = useState(() => {
    const requestedInterest = searchParams.get('interest') || ''
    return contactInterests.includes(requestedInterest) ? requestedInterest : ''
  })

  async function submit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    try {
      await api.createLead({
        firstName: String(data.get('firstName') || ''),
        lastName: String(data.get('lastName') || ''),
        email: String(data.get('email') || ''),
        interest: String(data.get('interest') || ''),
        message: String(data.get('message') || ''),
        consent: true,
      })
      setSent(true)
      notify('Thank you. A Meridian advisor will be in touch shortly.')
    } catch (error) {
      notify(error.message)
    }
  }
  return <>
    <PageIntro eyebrow="Start a conversation" title="Tell us what home means to you." copy="Whatever you’re considering, we’re here to listen. We’ll connect you with the right local advisor."/>
    <main className="container contact-layout"><section className="contact-details"><p className="eyebrow">WE’RE HERE TO HELP</p><h2>A good first step<br/>is a simple hello.</h2><p>Share a little about what you’re looking for and an advisor with the right local knowledge will be in touch.</p><a href="mailto:hello@meridianestates.com">hello@meridianestates.com</a><a href="tel:+251983708869">+251983708869</a><span>Monday–Friday, 9am–6pm GMT</span><div className="contact-promise"><CheckCircle2 size={20}/><span>Every conversation is private and without obligation.</span></div></section>
      <form className="contact-form" onSubmit={submit}><p className="eyebrow">YOUR ENQUIRY</p><div className="form-row"><label>First name<input name="firstName" required minLength="2" autoComplete="given-name" placeholder="Your first name"/></label><label>Last name<input name="lastName" required minLength="2" autoComplete="family-name" placeholder="Your last name"/></label></div><label>Email address<input name="email" required type="email" autoComplete="email" placeholder="you@example.com"/></label><label>I'm interested in<select name="interest" required value={interest} onChange={(event)=>setInterest(event.target.value)}><option value="" disabled>Please select</option>{contactInterests.map((option)=><option key={option}>{option}</option>)}</select></label><label>How can we help?<textarea name="message" rows="4" placeholder="Tell us a little about what you have in mind"/></label><label className="consent"><input required type="checkbox"/> I agree to be contacted by Meridian Global Estates about my enquiry.</label><button className="button button-dark" disabled={sent}>{sent?'Enquiry received':'Send your enquiry'} <ArrowRight size={16}/></button><small>By submitting, you agree to our privacy policy.</small></form>
    </main>
    <section className="contact-locations"><div className="container"><p className="eyebrow">AROUND THE WORLD, CLOSE TO HOME</p><h2>Local insight wherever life takes you.</h2><div className="office-grid">{[
      ['London','32 Grosvenor Street, Mayfair','+251983708869','london@meridianestates.com','51.509865,-0.1445'],
      ['Dubai','Palm Jumeirah, The Crescent','+971 4 555 0188','dubai@meridianestates.com','25.1124,55.139'],
      ['New York','432 Park Avenue, Manhattan','+1 212 555 0188','newyork@meridianestates.com','40.7831,-73.9712'],
      ['Lisbon','Av. da Liberdade 110','+351 21 555 0188','lisbon@meridianestates.com','38.7169,-9.1505'],
    ].map(([city,address,phone,email])=><article key={city}><p className="eyebrow">{city}</p><h3>{address}</h3><a href={`tel:${phone.replace(/[^+\d]/g,'')}`}>{phone}</a><a href={`mailto:${email}`}>{email}</a><span>Monday–Friday, 9am–6pm</span></article>)}</div><div className="contact-map"><MapContainer center={[25.0,20.0]} zoom={2} scrollWheelZoom={false} minZoom={2}><TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap"/>{[[51.509865,-0.1445],[25.1124,55.139],[40.7831,-73.9712],[38.7169,-9.1505]].map((point,i)=><CircleMarker key={i} center={point} radius={9} pathOptions={{color:'#FFFFFF',weight:2,fillColor:'#FF5B35',fillOpacity:1}}/>)}</MapContainer></div></div></section>
  </>
}
