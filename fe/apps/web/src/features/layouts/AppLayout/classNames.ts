import { cn } from "@heroui/react"

/** The classes of the document's `<body>`: `site` is where the document-wide rules of `site.fragment.css` start, then the brand typeface. */
export const bodyClassName = (fontClass: string): string => cn("site", fontClass)
