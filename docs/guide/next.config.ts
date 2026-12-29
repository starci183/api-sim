import { dirname } from "node:path"
import { fileURLToPath } from "node:url"
import type { NextConfig } from "next"
import nextra from "nextra"

const withNextra = nextra({ search: { codeblocks: false } })

/** The site folder: the site is not a workspace of the repository, so it is its own root. */
const SITE_ROOT = dirname(fileURLToPath(import.meta.url))

const nextConfig: NextConfig = {
    output: "standalone",
    outputFileTracingRoot: SITE_ROOT,
    reactStrictMode: true,
    i18n: { locales: ["vi", "en"], defaultLocale: "vi" },
    turbopack: { root: SITE_ROOT },
}

export default withNextra(nextConfig)
