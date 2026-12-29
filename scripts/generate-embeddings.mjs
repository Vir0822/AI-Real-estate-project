// One-time script: precomputes embeddings for the catalog descriptions with Voyage AI
// and saves them to mocks/property-embeddings.json. Only run it again if the catalog changes.
//
// Usage: pnpm run embeddings:generate (reads VOYAGE_API_KEY from .env). Needs Node 22.18+ to import the .ts catalog.

import { writeFile } from "node:fs/promises"
import { EMBEDDING_MODEL } from "../lib/config/embedding-model.ts"
import { properties } from "../mocks/properties.ts"

const VOYAGE_API_KEY = process.env.VOYAGE_API_KEY

if (!VOYAGE_API_KEY) {
  console.error("Missing VOYAGE_API_KEY. Get a free one at https://dash.voyageai.com and run this again.")
  process.exit(1)
}

function embeddingText(property) {
  return [property.title, property.description, property.neighborhood, property.city, property.amenities.join(", ")].join(
    ". "
  )
}

async function embedDocuments(texts) {
  const response = await fetch("https://api.voyageai.com/v1/embeddings", {
    method: "POST",
    headers: { Authorization: `Bearer ${VOYAGE_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: EMBEDDING_MODEL, input: texts, input_type: "document" }),
  })

  if (!response.ok) {
    throw new Error(`Voyage API error ${response.status}: ${await response.text()}`)
  }

  const data = await response.json()
  return data.data.map((item) => item.embedding)
}

const texts = properties.map(embeddingText)
const embeddings = await embedDocuments(texts)
const output = properties.map((property, index) => ({ id: property.id, embedding: embeddings[index] }))

await writeFile(new URL("../mocks/property-embeddings.json", import.meta.url), JSON.stringify(output))

console.log(`Generated embeddings for ${output.length} properties (model ${EMBEDDING_MODEL}).`)
