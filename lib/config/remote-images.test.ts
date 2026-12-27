import { readFileSync, readdirSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"
import { REMOTE_IMAGES } from "@/lib/config/remote-images"

const root = fileURLToPath(new URL("../..", import.meta.url))

function photosInSource(): string[] {
  const files = ["app", "components", "mocks"].flatMap((folder) =>
    readdirSync(`${root}/${folder}`, { recursive: true, encoding: "utf-8" })
      .filter((file) => /\.tsx?$/.test(file) && !file.includes(".test."))
      .map((file) => `${root}/${folder}/${file}`)
  )
  const found = files.flatMap((file) => readFileSync(file, "utf-8").match(/https:\/\/images\.unsplash\.com\/[^"'`\s]+/g) ?? [])
  return [...new Set(found)].sort()
}

describe("REMOTE_IMAGES", () => {
  it("lists exactly the photos the site uses: no broken images, nothing extra allowed", () => {
    expect([...REMOTE_IMAGES].sort()).toEqual(photosInSource())
  })

  it("fits in the 50 patterns Next.js accepts", () => {
    expect(REMOTE_IMAGES.length).toBeLessThanOrEqual(50)
  })
})
