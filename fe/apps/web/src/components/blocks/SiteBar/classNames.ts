import { cn } from "@heroui/react"

/** What a phone leaves to its bottom bar. */
export const WIDE_ONLY_CLASS_NAME: string | undefined = cn("hidden", "md:block")

/** What a wide screen has in its side bar. */
export const PHONE_ONLY_CLASS_NAME: string | undefined = cn("md:hidden")
