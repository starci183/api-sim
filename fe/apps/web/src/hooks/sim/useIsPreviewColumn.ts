"use client"

import { useMedia } from "@/hooks/reuseables"

/**
 * Where the panes of a preview have no room for two columns: a phone, and the widths where the side bar stands and takes
 * it. The same widths as the pane grid's own: the side bar shows above 56rem, the grid splits from 48rem of its own.
 */
const ONE_COLUMN = "(max-width: 47.9375rem), (min-width: 56.0625rem) and (max-width: 63.9375rem)"

/** True where a preview is one column, read top to bottom. The server draws the wide page. */
export const useIsPreviewColumn = (): boolean => useMedia(ONE_COLUMN)
