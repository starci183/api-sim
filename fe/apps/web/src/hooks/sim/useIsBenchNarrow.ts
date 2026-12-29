"use client"

import { useMedia } from "@/hooks/reuseables"

/** Below this width the right column of a workbench is narrower than its five scenarios side by side. */
const NARROW = "(max-width: 79.9375rem)"

/** True where the scenarios of a vendor do not all fit on one line, so none of them would stand out of sight. */
export const useIsBenchNarrow = (): boolean => useMedia(NARROW)
