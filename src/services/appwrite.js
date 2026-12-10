import { AppwriteException, Databases, ID, Permission, Role } from 'appwrite'
import { client } from '../lib/appwrite.ts'

const DEFAULT_DATABASE_ID = 'meridian'
const DEFAULT_COLLECTION_IDS = Object.freeze({
  leads: 'leads',
  viewings: 'viewings',
  alerts: 'alerts',
  analytics: 'analytics',
  favorites: 'favorites',
})

const databaseId = import.meta.env.VITE_APPWRITE_DATABASE_ID || DEFAULT_DATABASE_ID
const collections = {
  leads: import.meta.env.VITE_APPWRITE_LEADS_COLLECTION_ID || DEFAULT_COLLECTION_IDS.leads,
  viewings: import.meta.env.VITE_APPWRITE_VIEWINGS_COLLECTION_ID || DEFAULT_COLLECTION_IDS.viewings,
  alerts: import.meta.env.VITE_APPWRITE_ALERTS_COLLECTION_ID || DEFAULT_COLLECTION_IDS.alerts,
  analytics: import.meta.env.VITE_APPWRITE_ANALYTICS_COLLECTION_ID || DEFAULT_COLLECTION_IDS.analytics,
  favorites: import.meta.env.VITE_APPWRITE_FAVORITES_COLLECTION_ID || DEFAULT_COLLECTION_IDS.favorites,
}

const databases = new Databases(client)

function createDocument(collectionId, data) {
  return databases.createDocument({
    databaseId,
    collectionId,
    documentId: ID.unique(),
    data,
    permissions: [],
  })
}

export const appwriteApi = {
  createLead: (payload) => createDocument(collections.leads, payload),
  createViewing: (payload) => createDocument(collections.viewings, payload),
  createAlert: (payload) => createDocument(collections.alerts, payload),
  createAnalyticsEvent: (name, properties = {}) => createDocument(collections.analytics, {
    name,
    properties: JSON.stringify(properties),
  }),
  async saveFavorites(userId, propertyIds) {
    const permissions = [
      Permission.read(Role.user(userId)),
      Permission.update(Role.user(userId)),
      Permission.delete(Role.user(userId)),
    ]
    const data = { propertyIds }
    try {
      return await databases.createDocument({
        databaseId,
        collectionId: collections.favorites,
        documentId: userId,
        data,
        permissions,
      })
    } catch (error) {
      if (!(error instanceof AppwriteException) || error.code !== 409) throw error
      return databases.updateDocument({
        databaseId,
        collectionId: collections.favorites,
        documentId: userId,
        data,
        permissions,
      })
    }
  },
}
