import { Client, Databases, Permission, Role } from 'node-appwrite'

const DEFAULT_ENDPOINT = 'https://fra.cloud.appwrite.io/v1'
const DEFAULT_PROJECT_ID = '6b1b1862001d9c0ac6a8'
const DEFAULT_DATABASE_ID = 'meridian'
const DEFAULT_COLLECTION_IDS = Object.freeze({
  leads: 'leads',
  viewings: 'viewings',
  alerts: 'alerts',
  analytics: 'analytics',
  favorites: 'favorites',
})

const apiKey = process.env.APPWRITE_API_KEY
if (!apiKey) throw new Error('Set APPWRITE_API_KEY before running this script')

const endpoint = process.env.APPWRITE_ENDPOINT || DEFAULT_ENDPOINT
const projectId = process.env.APPWRITE_PROJECT_ID || DEFAULT_PROJECT_ID
const databaseId = process.env.APPWRITE_DATABASE_ID || DEFAULT_DATABASE_ID
const collectionIds = {
  leads: process.env.APPWRITE_LEADS_COLLECTION_ID || DEFAULT_COLLECTION_IDS.leads,
  viewings: process.env.APPWRITE_VIEWINGS_COLLECTION_ID || DEFAULT_COLLECTION_IDS.viewings,
  alerts: process.env.APPWRITE_ALERTS_COLLECTION_ID || DEFAULT_COLLECTION_IDS.alerts,
  analytics: process.env.APPWRITE_ANALYTICS_COLLECTION_ID || DEFAULT_COLLECTION_IDS.analytics,
  favorites: process.env.APPWRITE_FAVORITES_COLLECTION_ID || DEFAULT_COLLECTION_IDS.favorites,
}

const client = new Client()
  .setEndpoint(endpoint)
  .setProject(projectId)
  .setKey(apiKey)
const databases = new Databases(client)

const publicCreate = [Permission.create(Role.any())]
const userOnly = [
  Permission.create(Role.users()),
  Permission.read(Role.users()),
  Permission.update(Role.users()),
  Permission.delete(Role.users()),
]

const collections = [
  {
    id: collectionIds.leads,
    name: 'Leads',
    permissions: publicCreate,
    attributes: [
      ['string', 'firstName', 80, true],
      ['string', 'lastName', 80, true],
      ['string', 'email', 160, true],
      ['string', 'interest', 120, true],
      ['string', 'message', 2000, false],
      ['boolean', 'consent', true],
      ['string', 'propertyId', 36, false],
      ['string', 'status', 20, false, 'new'],
    ],
  },
  {
    id: collectionIds.viewings,
    name: 'Viewings',
    permissions: publicCreate,
    attributes: [
      ['string', 'name', 120, true],
      ['string', 'email', 160, true],
      ['string', 'date', 10, true],
      ['string', 'message', 2000, false],
      ['string', 'propertyId', 36, true],
      ['boolean', 'consent', true],
      ['string', 'status', 20, false, 'requested'],
    ],
  },
  {
    id: collectionIds.alerts,
    name: 'Alerts',
    permissions: publicCreate,
    attributes: [
      ['string', 'email', 160, true],
      ['string', 'city', 100, false],
      ['string', 'country', 100, false],
      ['integer', 'minPrice', false],
      ['integer', 'maxPrice', false],
      ['string', 'propertyType', 100, false],
      ['boolean', 'consent', true],
      ['string', 'status', 20, false, 'active'],
    ],
  },
  {
    id: collectionIds.analytics,
    name: 'Analytics',
    permissions: publicCreate,
    attributes: [
      ['string', 'name', 100, true],
      ['string', 'properties', 5000, true],
    ],
  },
  {
    id: collectionIds.favorites,
    name: 'Favorites',
    permissions: userOnly,
    attributes: [
      ['string', 'propertyIds', 36, true, null, true],
    ],
  },
]

function isNotFound(error) {
  return error?.code === 404
}

async function ensureDatabase() {
  try {
    await databases.get(databaseId)
  } catch (error) {
    if (!isNotFound(error)) throw error
    await databases.create({
      databaseId,
      name: 'Meridian',
      enabled: true,
      description: 'Meridian Global Estates application data',
    })
  }
}

async function ensureCollection(definition) {
  try {
    await databases.createCollection({
      databaseId,
      collectionId: definition.id,
      name: definition.name,
      permissions: definition.permissions,
      documentSecurity: true,
      enabled: true,
      attributes: definition.attributes.map((attribute) => {
        const [type, key, sizeOrRequired, required, xdefault, array] = attribute
        if (type === 'string') {
          return {
            key,
            type,
            size: sizeOrRequired,
            required: Boolean(required),
            default: xdefault ?? undefined,
            array: Boolean(array),
          }
        }
        return {
          key,
          type,
          required: Boolean(sizeOrRequired),
        }
      }),
    })
  } catch (error) {
    if (error?.code !== 409) throw error
    console.log(`Collection ${definition.name} already exists`)
  }
}

async function main() {
  await ensureDatabase()
  for (const definition of collections) {
    await ensureCollection(definition)
    console.log(`Prepared ${definition.name}`)
  }
  console.log(`Appwrite database '${databaseId}' is ready`)
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
