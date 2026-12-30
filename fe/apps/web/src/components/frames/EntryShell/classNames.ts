import { cn } from "@heroui/react"

/** The strip stays at the top of the window and takes no height of its own: the frame below is one window tall, so its foot stays in sight. */
export const STRIP_CLASS_NAME: string | undefined = cn("sticky", "top-0", "z-10", "h-0")

/** The name of the tool starts the line that the frame would end with its tools, clear of the strip over it. */
export const BRAND_CLASS_NAME: string | undefined = cn("flex-1", "pt-12")

/** The box a picture of the tool stands in, for the look it takes in the dark theme. */
export const PICTURE_CLASS_NAME: string | undefined = cn("site-picture")
