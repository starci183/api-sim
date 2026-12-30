import { cn } from "@heroui/react"

/** One column on a narrow page, two from the wide step: what one does beside what the app received. */
export const WORKBENCH_CLASS_NAME: string | undefined = cn(
    "flex",
    "flex-col",
    "gap-6",
    "lg:grid",
    "lg:grid-cols-5",
    "lg:items-start",
    "lg:gap-8",
)

/** The left column; on a narrow page its parts join the one column. */
export const LEAD_CLASS_NAME: string | undefined = cn("contents", "lg:col-span-2", "lg:flex", "lg:flex-col", "lg:gap-4")

/** The right column; on a narrow page its parts join the one column. */
export const REST_CLASS_NAME: string | undefined = cn("contents", "lg:col-span-3", "lg:flex", "lg:flex-col", "lg:gap-6")

/** The missing address comes first on a narrow page, since nothing arrives without it. */
export const NOTICE_CLASS_NAME: string | undefined = cn("order-1", "min-w-0", "empty:hidden", "lg:order-2")

/** The thing one does. */
export const ACT_CLASS_NAME: string | undefined = cn("order-2", "min-w-0", "empty:hidden", "lg:order-none")

/** How the vendor behaves. */
export const SCENARIO_CLASS_NAME: string | undefined = cn("order-3", "min-w-0", "empty:hidden", "lg:order-1")

/** What the app received. */
export const RECEIVED_CLASS_NAME: string | undefined = cn("order-4", "min-w-0", "empty:hidden", "lg:order-3")

/** The clock and the data, last on a narrow page. */
export const CONTROLS_CLASS_NAME: string | undefined = cn("order-5", "min-w-0", "empty:hidden", "lg:order-none")
