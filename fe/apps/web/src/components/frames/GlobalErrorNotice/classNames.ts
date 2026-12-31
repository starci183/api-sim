import { cn } from "@heroui/react"

/** The class of the document's `<body>`: the brand typeface the page hands over, as the root layout sets it. */
export const bodyClassName = (fontClass: string): string => fontClass

/** The box of the picture the light theme shows. */
export const LIGHT_PICTURE_CLASS_NAME: string | undefined = cn("site-picture-light")

/** The box of its dark sibling, which the dark theme shows in its place. */
export const DARK_PICTURE_CLASS_NAME: string | undefined = cn("site-picture-dark")
