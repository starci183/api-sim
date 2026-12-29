import { useShopScopeStore } from "./store"
import { useShopScope } from "./useShopScope"

/** The shop on screen and the bank account picked for SePay. */
export interface ShopAccountRead {
    readonly shop: string | undefined
    readonly account: string | undefined
    readonly isReady: boolean
}

/** What a call of a vendor names. */
export const useShopAccount = (): ShopAccountRead => {
    const { shop, isReady } = useShopScope()
    const account = useShopScopeStore((state) => state.account)
    return { shop, account: account ?? undefined, isReady }
}
