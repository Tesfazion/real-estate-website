import { Suspense, lazy, useEffect } from 'react'
import { Helmet, HelmetProvider } from 'react-helmet-async'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { AppProvider } from './context/AppContext.jsx'
import { BackToTop, Footer, Header, Toast } from './components/Shared'
import { SignIn } from './pages/SignIn'
import { SignUp } from './pages/SignUp'
import { AdminDashboard } from './pages/AdminDashboard'
import { ClientDashboard } from './pages/ClientDashboard'
const Home = lazy(() => import('./pages/PropertyPages').then(module => ({ default: module.Home })))
const Properties = lazy(() => import('./pages/PropertyPages').then(module => ({ default: module.Properties })))
const PropertyDetail = lazy(() => import('./pages/PropertyPages').then(module => ({ default: module.PropertyDetail })))
const About = lazy(() => import('./pages/InfoPages').then(module => ({ default: module.About })))
const Contact = lazy(() => import('./pages/InfoPages').then(module => ({ default: module.Contact })))
const Destinations = lazy(() => import('./pages/InfoPages').then(module => ({ default: module.Destinations })))
const Services = lazy(() => import('./pages/InfoPages').then(module => ({ default: module.Services })))
const Compare = lazy(() => import('./pages/CollectionPages').then(module => ({ default: module.Compare })))
const Favorites = lazy(() => import('./pages/CollectionPages').then(module => ({ default: module.Favorites })))
const NotFound = lazy(() => import('./pages/CollectionPages').then(module => ({ default: module.NotFound })))
const Privacy = lazy(() => import('./pages/CollectionPages').then(module => ({ default: module.Privacy })))
const Terms = lazy(() => import('./pages/CollectionPages').then(module => ({ default: module.Terms })))

function RouteEffects() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'auto' }) }, [pathname])
  return null
}

function Seo() {
  const { pathname } = useLocation()
  const labels = {
    '/': 'Exceptional homes, thoughtfully found',
    '/properties': 'Explore our property collection',
    '/destinations': 'Discover our global destinations',
    '/services': 'Personal real estate services',
    '/about': 'Our perspective on real estate',
    '/contact': 'Speak with a Meridian advisor',
    '/favorites': 'Your saved homes',
    '/compare': 'Compare properties',
  }
  const title = labels[pathname] || (pathname.startsWith('/properties/') ? 'Explore this exceptional home' : 'Meridian Global Estates')
  return <Helmet><title>{title} | Meridian Global Estates</title><meta name="description" content="Discover exceptional homes and personal real estate advice across the world's most desirable destinations with Meridian Global Estates."/></Helmet>
}

function AppLayout() {
  const { pathname } = useLocation()
  const isDashboard = pathname.startsWith('/admin') || pathname.startsWith('/dashboard')
  return <>
    <RouteEffects/><Seo/>
    {!isDashboard && <Header/>}
    <Suspense fallback={<div className="route-loading" aria-label="Loading page"/>}><Routes>
    <Route path="/" element={<Home/>}/>
    <Route path="/properties" element={<Properties/>}/>
    <Route path="/properties/:id" element={<PropertyDetail/>}/>
    <Route path="/destinations" element={<Destinations/>}/>
    <Route path="/services" element={<Services/>}/>
    <Route path="/about" element={<About/>}/>
    <Route path="/contact" element={<Contact/>}/>
    <Route path="/favorites" element={<Favorites/>}/>
    <Route path="/compare" element={<Compare/>}/>
    <Route path="/privacy" element={<Privacy/>}/>
    <Route path="/terms" element={<Terms/>}/>
    <Route path="/sign-in" element={<SignIn/>}/>
    <Route path="/sign-up" element={<SignUp/>}/>
    <Route path="/dashboard" element={<ClientDashboard/>}/>
    <Route path="/admin" element={<AdminDashboard/>}/>
    <Route path="/admin/login" element={<AdminDashboard/>}/>
    <Route path="*" element={<NotFound/>}/>
    </Routes></Suspense>
    {!isDashboard && <Footer/>}
    {!isDashboard && <BackToTop/>}
    <Toast/>
  </>
}

function Site() {
  return <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><AppLayout/></BrowserRouter>
}

export default function App() {
  return <HelmetProvider><AppProvider><Site/></AppProvider></HelmetProvider>
}
