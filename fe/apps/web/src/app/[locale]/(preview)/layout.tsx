import type { ReactNode } from "react"
import { PublicLayout } from "@/features/layouts/PublicLayout"

type LayoutProps = { readonly children: ReactNode }

/** The phones stand in the tool's own bar, without the strip of the other pages. */
const Layout = (props: LayoutProps) => <PublicLayout content={props.children} isPreview />

export default Layout
