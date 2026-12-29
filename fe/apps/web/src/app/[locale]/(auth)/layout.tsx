import type { ReactNode } from "react"
import { EntryLayout } from "@/features/layouts/EntryLayout"

type LayoutProps = { readonly children: ReactNode }

/** The sign-in and sign-up pages stand in a frame without the bars of the tool. */
const Layout = (props: LayoutProps) => <EntryLayout content={props.children} />

export default Layout
