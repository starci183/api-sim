import type { Metadata } from "next"

/** The mark in front of every document title; the tool's own name, so it reads the same in every language. */
const TITLE_MARK = "[api-sim]"

/**
 * A document title with the simulator's mark in front, in every language, so a browser tab never passes for the
 * vendor's page.
 */
export const simTitle = (title: string): string => `${TITLE_MARK} ${title}`

/** The metadata of every page: the marked title, and never indexed. */
export const simMetadata = (title: string): Metadata => ({
    title: { absolute: simTitle(title) },
    robots: { index: false, follow: false },
    referrer: "no-referrer",
})

/**
 * The metadata of a permission page: its title stands alone, and each language's title starts with the mark that says
 * the page is simulated.
 */
export const consentMetadata = (title: string): Metadata => ({ ...simMetadata(title), title: { absolute: title } })
