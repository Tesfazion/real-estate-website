import { useEffect, useMemo, useState } from 'react'
import { AppContext } from './appContext'
import { platformApi } from '../services/platform'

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
    platformApi.auth.me()
      .then((sessionUser) => {
        if (active) setUser(sessionUser)
      })
      .finally(() => {
        if (active) setAuthLoading(false)
      })
    return () => { active = false }
  }, [])
  useEffect(() => {
    if (authLoading || !user) return
    platformApi.favorites.save(user.id, favorites)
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
      setFavorites((items) => {
        const removing = items.includes(id)
        setToast(removing ? 'Removed from saved homes' : 'Added to saved homes')
        return removing ? items.filter((item) => item !== id) : [...items, id]
      })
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
    login: async (credentials) => {
      const sessionUser = await platformApi.auth.login(credentials)
      setUser(sessionUser)
      const saved = await platformApi.favorites.get(sessionUser.id)
      setFavorites(saved)
      return sessionUser
    },
    register: async (details) => {
      const sessionUser = await platformApi.auth.register(details)
      if (sessionUser.requiresEmailConfirmation) return sessionUser
      setUser(sessionUser)
      setFavorites([])
      return sessionUser
    },
    updateProfile: async (changes) => {
      if (!user) throw new Error('Sign in to update your profile.')
      const sessionUser = await platformApi.auth.updateProfile(user.id, changes)
      setUser(sessionUser)
      return sessionUser
    },
    signOut: async () => {
      await platformApi.auth.logout()
      setUser(null)
      setToast('Signed out')
    },
    exportData: async () => {
      if (!user) throw new Error('Sign in to export your data.')
      return platformApi.auth.exportData(user.id)
    },
    deleteAccount: async () => {
      if (!user) throw new Error('Sign in to delete your account.')
      await platformApi.auth.deleteAccount(user.id)
      setUser(null)
      setFavorites([])
      setToast('Your account data was deleted')
    },
    changePassword: async (currentPassword, newPassword) => {
      await platformApi.auth.changePassword(currentPassword, newPassword)
      setToast('Password changed')
    },
  }), [favorites, compare, currency, language, theme, toast, user, authLoading])
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
