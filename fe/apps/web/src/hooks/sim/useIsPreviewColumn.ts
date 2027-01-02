"use client"

import { useMedia } from "@/hooks/reuseables"

/**
 * Where the panes of a preview have no room for two columns: the pane grid splits from 48rem of its own, and the side bar
 * takes 16rem of the window before that.
 */
const ONE_COLUMN = "(max-width: 63.9375rem)"

/** True where a preview is one column, read top to bottom. The server draws the wide page. */
export const useIsPreviewColumn = (): boolean => useMedia(ONE_COLUMN)
