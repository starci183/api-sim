import type { ReactNode } from "react"
import { WorkspaceLayout } from "@/features/layouts/WorkspaceLayout"

type LayoutProps = { readonly children: ReactNode }

/** The pages of the tool stand in the app's frame; the public page at "/" does not. */
const Layout = (props: LayoutProps) => <WorkspaceLayout content={props.children} />

export default Layout
