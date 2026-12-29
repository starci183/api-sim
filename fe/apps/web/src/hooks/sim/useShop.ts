"use client"

import { useGetSimShopsSwr } from "@/hooks/swr"
import type { Shop } from "@/modules/types"

/** The shop a preview draws. */
export interface ShopRead {
    readonly shop: Shop | undefined
    readonly isFailed: boolean
    readonly reload: () => void
}

/** The shop of the given id; without one, or for one that is gone, the first shop. */
export const useShop = (shopId?: string): ShopRead => {
    const read = useGetSimShopsSwr()
    return {
        shop: read.data?.find((each) => each.id === shopId) ?? read.data?.[0],
        isFailed: read.data === undefined && read.error !== undefined,
        reload: () => void read.mutate(),
    }
}
