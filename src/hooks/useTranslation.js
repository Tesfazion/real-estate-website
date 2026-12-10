import { useApp } from '../context/useApp'
import en from '../i18n/en.json'
import ar from '../i18n/ar.json'

export function useTranslation() {
  const { language } = useApp()
  const dictionary = language === 'AR' ? ar : en
  return (key) => key.split('.').reduce((value, segment) => value?.[segment], dictionary) || key
}
