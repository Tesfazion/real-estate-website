import { mkdir, readFile, rename, rm, unlink, writeFile } from 'node:fs/promises'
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
  try {
    await rename(temporary, dataFile)
  } catch (error) {
    if (!['EPERM', 'EEXIST', 'EACCES'].includes(error.code)) {
      await rm(temporary, { force: true })
      throw error
    }

    const backup = `${dataFile}.${randomUUID()}.bak`
    try {
      await rename(dataFile, backup)
      try {
        await rename(temporary, dataFile)
      } catch (replacementError) {
        await rename(backup, dataFile)
        throw replacementError
      }
      await unlink(backup)
    } catch (replacementError) {
      await rm(temporary, { force: true })
      throw replacementError
    }
  }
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
