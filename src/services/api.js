import { appwriteApi } from './appwrite'

export const api = {
  createLead: appwriteApi.createLead,
  createViewing: appwriteApi.createViewing,
  createAlert: appwriteApi.createAlert,
  trackEvent: (name, properties = {}) => appwriteApi.createAnalyticsEvent(name, properties),
}
