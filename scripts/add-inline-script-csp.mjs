// Runs after `next build` (see "build" in package.json): gives every prerendered page a policy that only allows
// its own inline scripts. The hashes only exist once the pages do, so it can't be part of the app's code.

import { existsSync } from "node:fs"
import { readdir, readFile, writeFile } from "node:fs/promises"
import { addInlineScriptPolicy, hasInlineScriptPolicy } from "../lib/config/inline-script-csp.ts"

// Next.js keeps the pages in different subfolders of `server` depending on where it builds. On Vercel, its
// adapter has also prepared what gets deployed in `output` by now, and those are the files visitors receive.
const folders = [new URL("../.next/server/", import.meta.url), new URL("../.next/output/", import.meta.url)]

for (const folder of folders.filter((url) => existsSync(url))) {
  const pages = (await readdir(folder, { recursive: true })).filter((file) => file.endsWith(".html"))
  if (pages.length === 0) throw new Error(`No prerendered pages found in ${folder.pathname}: did Next.js move them?`)

  let added = 0
  for (const page of pages) {
    const file = new URL(page.replaceAll("\\", "/").split("/").map(encodeURIComponent).join("/"), folder)
    const html = await readFile(file, "utf-8")
    // The adapter hard-links files when it can: the copy in `output` may already have its policy.
    if (hasInlineScriptPolicy(html)) continue
    await writeFile(file, addInlineScriptPolicy(html))
    added++
  }
  console.log(`Inline script policy: ${pages.length} pages in ${folder.pathname.split("/").at(-2)}, ${added} added now.`)
}
