import type { Metadata } from "next"
import type { ReactElement } from "react"
import { consentMetadata } from "@/modules/metadata"
import { GoogleConsentPageBase } from "./component"

/** What the address carries. */
type GoogleConsentPageProps = {
    readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>>
}

/** The document title of this page. */
export const googleConsentPageMetadata = (): Promise<Metadata> => consentMetadata("google")

/** The permission page the vendor port sends a person to. */
export const GoogleConsentPage = async (props: GoogleConsentPageProps): Promise<ReactElement> => {
    const { request } = await props.searchParams
    return <GoogleConsentPageBase props={{ requestId: typeof request === "string" ? request : "" }} />
}
