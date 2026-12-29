import { cn } from "@heroui/react"

/** The bar over the side bar, which a phone does not have. */
export const WIDE_ONLY_CLASS_NAME: string | undefined = cn("hidden", "md:block")

/** The bar of a phone, which names the page. */
export const PHONE_ONLY_CLASS_NAME: string | undefined = cn("md:hidden")
