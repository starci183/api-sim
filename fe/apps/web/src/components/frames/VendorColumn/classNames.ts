import { cn } from "@heroui/react"

const COLUMN = ["mx-auto", "flex", "w-full", "min-w-0", "flex-col", "gap-8"] as const

/** The column of a vendor's settings, and the narrower one of a page of keys. */
export const COLUMN_CLASS_NAMES: Readonly<Record<"narrow" | "wide", string | undefined>> = {
    narrow: cn(...COLUMN, "max-w-xl"),
    wide: cn(...COLUMN, "max-w-3xl"),
}
