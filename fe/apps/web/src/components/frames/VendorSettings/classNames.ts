import { cn } from "@heroui/react"

/** The settings, with the phone beside them on a wide page and under them on a narrow one. */
export const SETTINGS_CLASS_NAME: string | undefined = cn("flex", "flex-col", "gap-8", "xl:flex-row", "xl:items-start")

/** The lists and what behaves and keeps time. */
export const LISTS_CLASS_NAME: string | undefined = cn("flex", "min-w-0", "flex-1", "flex-col", "gap-8")

/** What customers see. */
export const PREVIEW_CLASS_NAME: string | undefined = cn("flex", "w-full", "shrink-0", "flex-col", "gap-4", "xl:w-80")
