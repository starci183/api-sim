import type { Metadata } from "next"
import type { ReactElement } from "react"
import { consentMetadata } from "@/modules/metadata"
import { SapoPermissionPageBase } from "./component"

/** What the address carries. */
type SapoPermissionPageProps = {
    readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>>
}

/** The document title of this page. */
export const sapoPermissionPageMetadata = (): Promise<Metadata> => consentMetadata("sapo")

/** The permission page the vendor port sends a person to. */
export const SapoPermissionPage = async (props: SapoPermissionPageProps): Promise<ReactElement> => {
    const { request } = await props.searchParams
    return <SapoPermissionPageBase props={{ requestId: typeof request === "string" ? request : "" }} />
}
