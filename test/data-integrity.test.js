import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

const EXPECTED_PROPERTY_IMAGE_COUNT = 3

function imageBase(url) {
  const parsed = new URL(url)
  return `${parsed.origin}${parsed.pathname}`
}

async function readJson(relativePath) {
  return JSON.parse(await readFile(new URL(relativePath, import.meta.url), 'utf8'))
}

test('property records have unique IDs and location-matched descriptions', async () => {
  const properties = await readJson('../src/data/properties.json')
  const ids = properties.map((property) => property.id)
  assert.equal(new Set(ids).size, ids.length)

  for (const property of properties) {
    const place = `${property.location.neighborhood}, ${property.location.city}`
    assert.ok(property.description.includes(place), `${property.id} description does not match ${place}`)
  }
})

test('property image galleries contain the card image and have enough views', async () => {
  const properties = await readJson('../src/data/properties.json')

  for (const property of properties) {
    assert.equal(property.images.length, EXPECTED_PROPERTY_IMAGE_COUNT, `${property.id} has an incomplete gallery`)
    const galleryBases = property.images.map(imageBase)
    assert.ok(galleryBases.includes(imageBase(property.image)), `${property.id} card image is missing from its gallery`)
  }
})

test('Addis Ababa and Nairobi use city-specific destination images', async () => {
  const destinations = await readJson('../src/data/destinations.json')
  const byName = Object.fromEntries(destinations.map((destination) => [destination.name, destination]))

  assert.ok(byName['Addis Ababa'].image.includes('35368884'))
  assert.ok(byName.Nairobi.image.includes('36964425'))
})
