import type { ReactNode } from "react"
import { WorkspaceLayout } from "@/features/layouts/WorkspaceLayout"

type LayoutProps = { readonly children: ReactNode }

/** An unknown address keeps the frame of the tool, and stands outside the loading group so it answers a real 404. */
const Layout = (props: LayoutProps) => <WorkspaceLayout content={props.children} />

export default Layout
