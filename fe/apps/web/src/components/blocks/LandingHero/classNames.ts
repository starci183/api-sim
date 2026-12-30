import { cn } from "@heroui/react"

/** The headline keeps the line break of its words. */
export const HEADLINE_CLASS_NAME: string | undefined = cn("whitespace-pre-line")

/** The two ways share the row of a phone and keep their own width beside the picture. */
export const WAY_CLASS_NAME: string | undefined = cn("flex-1", "sm:flex-none")

/** The box a picture of the tool stands in, for the look it takes in the dark theme. */
export const PICTURE_CLASS_NAME: string | undefined = cn("site-picture")
