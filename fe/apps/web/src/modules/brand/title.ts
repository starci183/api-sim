/** The mark in front of every document title; the tool's own name, so it reads the same in every language. */
const TITLE_MARK = "[api-sim]"

/**
 * A document title with the simulator's mark in front, in every language, so a browser tab never passes for the
 * vendor's page.
 */
export const simTitle = (title: string): string => `${TITLE_MARK} ${title}`
