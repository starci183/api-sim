"use client"

import { useMedia } from "@/hooks/reuseables"

/** Below this width a table of the Grammar draws each row as a list item. */
const PHONE = "(max-width: 47.9375rem)"

/** True on a phone, where a row is a list item and a column's name is not drawn. The server draws the wide table. */
export const useIsPhone = (): boolean => useMedia(PHONE)
