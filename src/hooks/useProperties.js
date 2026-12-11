import { useEffect, useState } from 'react'
import propertiesSeed from '../data/properties.json'
import { platformApi } from '../services/platform'

export function useProperties() {
  const [properties, setProperties] = useState(propertiesSeed)

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const items = await platformApi.properties.list()
        if (active) setProperties(items)
      } catch {
        if (active) setProperties(propertiesSeed)
      }
    }
    load()
    const refresh = () => load()
    window.addEventListener('meridian-platform-change', refresh)
    return () => {
      active = false
      window.removeEventListener('meridian-platform-change', refresh)
    }
  }, [])

  return properties
}
