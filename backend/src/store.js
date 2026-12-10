import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const folder = path.dirname(fileURLToPath(import.meta.url))
const dataFile = process.env.MERIDIAN_STORE_PATH || path.join(folder, '../data/store.json')
const empty = {
  users: [],
  leads: [],
  viewings: [],
  alerts: [],
  analytics: [],
  favorites: {},
  comparisons: {},
}
let writeQueue = Promise.resolve()

export async function readStore() {
  try {
    return JSON.parse(await readFile(dataFile, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return structuredClone(empty)
    throw error
  }
}

export async function writeStore(store) {
  await mkdir(path.dirname(dataFile), { recursive: true })
  const temporary = `${dataFile}.${randomUUID()}.tmp`
  await writeFile(temporary, JSON.stringify(store, null, 2), { mode: 0o600 })
  await rename(temporary, dataFile)
}

export function updateStore(update) {
  const operation = writeQueue.then(async () => {
    const store = await readStore()
    const result = await update(store)
    await writeStore(store)
    return result
  })
  writeQueue = operation.catch(() => {})
  return operation
}
