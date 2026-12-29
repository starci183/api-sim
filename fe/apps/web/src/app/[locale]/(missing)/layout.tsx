import type { ReactNode } from "react"
import { MissingLayout } from "@/features/layouts/MissingLayout"

type LayoutProps = { readonly children: ReactNode }

/** An unknown address keeps the reader's own frame, and stands outside the loading group so it answers a real 404. */
const Layout = (props: LayoutProps) => <MissingLayout content={props.children} />

export default Layout
