import { cn } from "@heroui/react"

/** The lists, with what stands beside them on a wide page and under them on a narrow one. */
export const SIDE_NOTE_CLASS_NAME: string | undefined = cn("flex", "flex-col", "gap-8", "xl:flex-row", "xl:items-start")

/** The lists. */
export const SIDE_NOTE_MAIN_CLASS_NAME: string | undefined = cn("flex", "min-w-0", "flex-1", "flex-col")

/** What stands beside them. */
export const SIDE_NOTE_SIDE_CLASS_NAME: string | undefined = cn("flex", "w-full", "shrink-0", "flex-col", "xl:w-80")
