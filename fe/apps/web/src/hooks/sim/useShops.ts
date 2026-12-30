"use client"

import { useSession } from "@/hooks/auth"
import { useGetSimShopsSwr } from "@/hooks/swr"
import { useShopScope, useShopScopeStore } from "@/hooks/zustand/shop-scope"
import type { Shop } from "@/modules/types"

/** The shops as a screen knows them, and the one on screen. */
export interface ShopsRead {
    readonly shops: ReadonlyArray<Shop>
    /** The shop on screen, once the list is read. */
    readonly shop: Shop | undefined
    readonly isOnly: boolean
    readonly isOnlyUnknown: boolean
    readonly choose: (id: string) => void
    /** Reads the list again; settles once the new list is here. */
    readonly reload: () => Promise<unknown>
}

const NONE: ReadonlyArray<Shop> = []

/** The shops, kept up to date for a reader with a session; in the one-shop mode the list holds that one alone. */
export const useShops = (): ShopsRead => {
    const read = useGetSimShopsSwr(useSession().status === "signed-in")
    const scope = useShopScope()
    const choose = useShopScopeStore((state) => state.choose)
    const isOnlyUnknown = useShopScopeStore((state) => state.isOnlyUnknown)
    const shops = read.data ?? NONE
    return {
        shops,
        shop: shops.find((each) => each.id === scope.shop),
        isOnly: scope.isOnly,
        isOnlyUnknown,
        choose,
        reload: () => read.mutate(),
    }
}
