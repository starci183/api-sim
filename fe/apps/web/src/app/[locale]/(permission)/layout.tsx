import type { ReactNode } from "react"
import { PermissionLayout } from "@/features/layouts/PermissionLayout"

type LayoutProps = { readonly children: ReactNode }

/** A vendor's permission screens stand alone under the strip: whoever sees one came from the app under test. */
const Layout = (props: LayoutProps) => <PermissionLayout content={props.children} />

export default Layout
