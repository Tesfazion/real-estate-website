const moneyCode = { USD: '$', EUR: '€', GBP: '£', AED: 'د.إ', ETB: 'Br' }
const conversions = { USD: 1, EUR: 0.92, GBP: 0.79, AED: 3.67, ETB: 129.5 }

export function formatPrice(price, currency = 'USD') {
  const value = price * conversions[currency] / conversions.USD
  return `${moneyCode[currency] || '$'}${new Intl.NumberFormat('en', { maximumFractionDigits: 0 }).format(value)}`
}
