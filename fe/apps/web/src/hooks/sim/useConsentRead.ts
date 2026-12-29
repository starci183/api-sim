"use client"

import { useGetSimConsentSwr } from "@/hooks/swr"
import { useLinkShop } from "./useLinkShop"
import type { ConsentState, ConsentVendorId } from "@/modules/types"

/** The open requests of one vendor, and how to read them again. */
export interface ConsentStateRead {
    /** Nothing in it until the first read answers. */
    readonly state: ConsentState
    readonly isLoading: boolean
    /** True when the read failed and nothing was read before. */
    readonly isFailed: boolean
    /** Reads again and answers what was read. */
    readonly reload: () => Promise<ConsentState | undefined>
}

const UNREAD: ConsentState = { requests: [], pages: [], account: undefined }

/** The vendor's side of a permission page, polled like every vendor view. */
export const useConsentRead = (vendor: ConsentVendorId): ConsentStateRead => {
    const read = useGetSimConsentSwr(vendor, useLinkShop())
    const isFailed = read.data === undefined && read.error !== undefined
    return {
        state: read.data ?? UNREAD,
        isLoading: read.data === undefined && !isFailed,
        isFailed,
        reload: () =>
            read.mutate().then(
                (state) => state,
                () => undefined,
            ),
    }
}
