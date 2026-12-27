// Runs after `next build` (see "build" in package.json): gives every prerendered page a policy that only allows
// its own inline scripts. The hashes only exist once the pages do, so it can't be part of the app's code.

import { readdir, readFile, writeFile } from "node:fs/promises"
import { addInlineScriptPolicy } from "../lib/config/inline-script-csp.ts"

const folder = new URL("../.next/server/app/", import.meta.url)
const pages = (await readdir(folder, { recursive: true })).filter((file) => file.endsWith(".html"))
if (pages.length === 0) throw new Error("No prerendered pages found in .next/server/app: did Next.js move them?")

for (const page of pages) {
  const file = new URL(page.replaceAll("\\", "/"), folder)
  await writeFile(file, addInlineScriptPolicy(await readFile(file, "utf-8")))
}

console.log(`Inline script policy added to ${pages.length} pages.`)
