import { copyFile, mkdir, stat } from 'node:fs/promises'
import path from 'node:path'

const source = process.env.MERIDIAN_STORE_PATH || path.join('backend', 'data', 'store.json')
const destinationFolder = process.env.MERIDIAN_BACKUP_FOLDER || path.join('backend', 'backups')
const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
const destination = path.join(destinationFolder, `store-${timestamp}.json`)

await mkdir(destinationFolder, { recursive: true })
const sourceStat = await stat(source)
if (!sourceStat.isFile()) throw new Error(`Store file not found: ${source}`)
await copyFile(source, destination)
console.log(`Backed up ${source} to ${destination}`)
