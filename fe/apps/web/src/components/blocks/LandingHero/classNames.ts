import { cn } from "@heroui/react"

/** The headline keeps the line break of its words. */
export const HEADLINE_CLASS_NAME: string | undefined = cn("whitespace-pre-line")

/** The two ways share the row of a phone and keep their own width beside the picture. */
export const WAY_CLASS_NAME: string | undefined = cn("flex-1", "sm:flex-none")

/** The box of the picture the light theme shows. */
export const LIGHT_PICTURE_CLASS_NAME: string | undefined = cn("site-picture-light")

/** The box of its dark sibling, which the dark theme shows in its place. */
export const DARK_PICTURE_CLASS_NAME: string | undefined = cn("site-picture-dark")
