import { useShopScopeStore } from "./store"

/** The shop every read and write of a vendor names. */
export interface ShopScopeRead {
    /** Absent only when the shops could not be read: the server then means the first one. */
    readonly shop: string | undefined
    readonly isOnly: boolean
    /** False while it is not known yet which shop to name. */
    readonly isReady: boolean
}

/** The tab's one shop when it has one, else the shop picked in the bar. */
export const useShopScope = (): ShopScopeRead => {
    const only = useShopScopeStore((scope) => scope.only)
    const chosen = useShopScopeStore((scope) => scope.chosen)
    const isAddressRead = useShopScopeStore((scope) => scope.isAddressRead)
    const isListFailed = useShopScopeStore((scope) => scope.isListFailed)
    const isOnlyUnknown = useShopScopeStore((scope) => scope.isOnlyUnknown)
    return {
        shop: only ?? chosen ?? undefined,
        isOnly: only !== null,
        isReady: isAddressRead && !isOnlyUnknown && (only !== null || chosen !== null || isListFailed),
    }
}
