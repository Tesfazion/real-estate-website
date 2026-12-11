import { platformApi } from './platform'

export const api = {
  createLead: platformApi.createLead,
  createViewing: platformApi.createViewing,
  createAlert: platformApi.createAlert,
  trackEvent: platformApi.trackEvent,
}
