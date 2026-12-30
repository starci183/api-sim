import type { Metadata } from "next"
import type { ReactElement } from "react"
import { consentMetadata } from "@/modules/metadata"
import { HaravanPermissionPageBase } from "./component"

/** What the address carries. */
type HaravanPermissionPageProps = {
    readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>>
}

/** The document title of this page. */
export const haravanPermissionPageMetadata = (): Promise<Metadata> => consentMetadata("haravan")

/** The permission page the vendor port sends a person to. */
export const HaravanPermissionPage = async (props: HaravanPermissionPageProps): Promise<ReactElement> => {
    const { request } = await props.searchParams
    return <HaravanPermissionPageBase props={{ requestId: typeof request === "string" ? request : "" }} />
}
