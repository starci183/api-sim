"use client"

import { useState } from "react"
import { META_DEFAULT_SCOPES } from "@/modules/config"
import type { ConsentPage, ConsentRequest, ConsentVendorId } from "@/modules/types"

/** What the person hands the app: the Pages and the permissions, all ticked until one is taken away. */
export interface ConsentGrants {
    readonly scopes: ReadonlyArray<string>
    readonly grantedScopes: ReadonlyArray<string>
    readonly pageIds: ReadonlyArray<string>
    readonly grantScopes: (scopes: ReadonlyArray<string>) => void
    readonly grantPages: (ids: ReadonlyArray<string>) => void
}

/** The ticks of one request. Facebook Login with no scope asks for every permission. */
export const useConsentGrants = (
    vendor: ConsentVendorId,
    request: ConsentRequest | undefined,
    pages: ReadonlyArray<ConsentPage>,
): ConsentGrants => {
    const [droppedScopes, setDroppedScopes] = useState<ReadonlyArray<string>>([])
    const [droppedPages, setDroppedPages] = useState<ReadonlyArray<string>>([])
    const asked = request?.scopes ?? []
    const scopes = asked.length === 0 && vendor === "meta" ? META_DEFAULT_SCOPES : asked
    const pageIds = pages.map((page) => page.id)
    return {
        scopes,
        grantedScopes: scopes.filter((scope) => !droppedScopes.includes(scope)),
        pageIds: pageIds.filter((id) => !droppedPages.includes(id)),
        grantScopes: (granted) => setDroppedScopes(scopes.filter((scope) => !granted.includes(scope))),
        grantPages: (ids) => setDroppedPages(pageIds.filter((id) => !ids.includes(id))),
    }
}
