import { cn } from "@heroui/react"

/** The strip stays at the top of the window however far the page is scrolled. */
export const STRIP_CLASS_NAME: string | undefined = cn("sticky", "top-0", "z-10")
