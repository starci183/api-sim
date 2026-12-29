import { useEffect } from "react"
import { useGetSimShopsSwr } from "@/hooks/swr"
import { useShopScopeStore } from "@/hooks/zustand/shop-scope"
import { navigation } from "@/modules/routes"
import { SessionStorage } from "@/modules/storage"

const ONLY_KEY = "api-sim.only-shop"
const ONLY_PARAM = "only"

/** The server's code of a failed read, or nothing. */
const toProblemCode = (error: Error | undefined): string =>
    error !== undefined && "code" in error && typeof error.code === "string" ? error.code : ""

/**
 * Keeps which shop this tab looks at. `?only=<id>` on any page is kept for the tab and taken off the address, so walking
 * on, a reload and "back" keep it; `?only=` with nothing leaves it. A picked shop that no longer exists gives way to the
 * first one.
 */
export const useShopScopeEffect = (isSignedIn: boolean): void => {
    const pathname = navigation.usePathname()
    const readAddress = useShopScopeStore((scope) => scope.readAddress)
    const choose = useShopScopeStore((scope) => scope.choose)
    const failList = useShopScopeStore((scope) => scope.failList)
    const setOnlyUnknown = useShopScopeStore((scope) => scope.setOnlyUnknown)
    const only = useShopScopeStore((scope) => scope.only)
    const chosen = useShopScopeStore((scope) => scope.chosen)
    const isAddressRead = useShopScopeStore((scope) => scope.isAddressRead)
    const shops = useGetSimShopsSwr(isSignedIn && isAddressRead)
    const { data, error } = shops

    useEffect(() => {
        const address = new URL(window.location.href)
        const asked = address.searchParams.get(ONLY_PARAM)
        if (asked !== null) {
            if (asked === "") SessionStorage.removeItem(ONLY_KEY)
            else SessionStorage.setItem(ONLY_KEY, asked)
            address.searchParams.delete(ONLY_PARAM)
            // no state of the router is passed on, so that it reads the new address as its own
            window.history.replaceState(null, "", address)
        }
        readAddress(SessionStorage.getItem(ONLY_KEY))
    }, [pathname, readAddress])

    useEffect(() => {
        failList(data === undefined && error !== undefined)
        setOnlyUnknown(only !== null && data === undefined && toProblemCode(error) === "SIMULATION_NOT_FOUND")
        if (only !== null || data === undefined || data.some((shop) => shop.id === chosen)) return
        choose(data[0]?.id ?? null)
    }, [data, error, only, chosen, choose, failList, setOnlyUnknown])
}
