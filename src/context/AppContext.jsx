import { useEffect, useMemo, useState } from 'react'
import { Account } from 'appwrite'
import { AppContext } from './appContext'
import { client } from '../lib/appwrite.ts'
import { appwriteApi } from '../services/appwrite'

const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback }
}

export function AppProvider({ children }) {
  const [favorites, setFavorites] = useState(() => read('meridian-favorites', []))
  const [compare, setCompare] = useState(() => read('meridian-compare', []))
  const [currency, setCurrency] = useState(() => read('meridian-currency', 'USD'))
  const [language, setLanguage] = useState(() => read('meridian-language', 'EN'))
  const [theme, setTheme] = useState(() => read('meridian-theme', 'light'))
  const [toast, setToast] = useState('')
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)

  useEffect(() => { localStorage.setItem('meridian-favorites', JSON.stringify(favorites)) }, [favorites])
  useEffect(() => { localStorage.setItem('meridian-compare', JSON.stringify(compare)) }, [compare])
  useEffect(() => { localStorage.setItem('meridian-currency', JSON.stringify(currency)) }, [currency])
  useEffect(() => { localStorage.setItem('meridian-language', JSON.stringify(language)) }, [language])
  useEffect(() => {
    localStorage.setItem('meridian-theme', JSON.stringify(theme))
    document.documentElement.dataset.theme = theme
  }, [theme])
  useEffect(() => {
    document.documentElement.dir = language === 'AR' ? 'rtl' : 'ltr'
    document.documentElement.lang = language.toLowerCase()
  }, [language])
  useEffect(() => {
    let active = true
    const account = new Account(client)
    account.get()
      .then((sessionUser) => {
        if (active) setUser(sessionUser)
      })
      .catch(() => {
        if (active) setUser(null)
      })
      .finally(() => {
        if (active) setAuthLoading(false)
      })
    return () => { active = false }
  }, [])
  useEffect(() => {
    if (authLoading || !user) return
    appwriteApi.saveFavorites(user.$id, favorites)
      .catch(() => setToast('Unable to sync saved homes'))
  }, [authLoading, user, favorites])
  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(''), 2800)
    return () => window.clearTimeout(timer)
  }, [toast])

  const value = useMemo(() => ({
    favorites, compare, currency, language, theme, toast, user, authLoading,
    notify: setToast,
    toggleFavorite: (id) => {
      setFavorites((items) => items.includes(id) ? items.filter((item) => item !== id) : [...items, id])
      setToast(favorites.includes(id) ? 'Removed from saved homes' : 'Added to saved homes')
    },
    toggleCompare: (id) => {
      setCompare((items) => {
        if (items.includes(id)) return items.filter((item) => item !== id)
        if (items.length >= 3) { setToast('You can compare up to 3 properties'); return items }
        setToast('Added to comparison')
        return [...items, id]
      })
    },
    setCurrency, setLanguage, setTheme,
    signOut: async () => {
      try {
        await new Account(client).deleteSession({ sessionId: 'current' })
        setUser(null)
        setToast('Signed out')
      } catch {
        setToast('Unable to sign out')
      }
    },
  }), [favorites, compare, currency, language, theme, toast, user, authLoading])
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
