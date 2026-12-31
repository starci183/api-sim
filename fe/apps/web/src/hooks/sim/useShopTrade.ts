"use client"

import { type ShopTrade, tradeOf } from "@/modules/simulation"
import { useShops } from "./useShops"

/** The trade of the shop on screen, from the kind it says at any vendor; null until it is read or when it says none. */
export const useShopTrade = (): ShopTrade | null => {
    const { shop } = useShops()
    const kinds = Object.values(shop?.places ?? {}).map((place) => place?.kind ?? "")
    return tradeOf(kinds.find((kind) => kind !== "") ?? "")
}
