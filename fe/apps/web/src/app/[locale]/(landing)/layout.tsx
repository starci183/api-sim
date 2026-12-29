import type { ReactNode } from "react"
import { PublicLayout } from "@/features/layouts/PublicLayout"

type LayoutProps = { readonly children: ReactNode }

/** The public page stands in its own small frame. */
const Layout = (props: LayoutProps) => <PublicLayout content={props.children} />

export default Layout
