"use client"

import { useShops } from "@/hooks/sim"
import { shopPictureUrl, type ShopPlace } from "@/modules/config"

/** What a phone draws of the shop on screen at one place. */
export interface ShopFace {
    readonly name: string
    readonly initials: string
    readonly picture: string | undefined
    readonly kind: string
    readonly greeting: string
    readonly isVerified: boolean
}

/** The shop's own profile at one place, or nothing when a phone shows the sample. */
export const useShopFace = (place: ShopPlace, isNeeded: boolean): ShopFace | undefined => {
    const account = useShops().shop?.accounts[place]
    if (!isNeeded || account === undefined) return undefined
    return {
        name: account.name,
        initials: account.name.slice(0, 1).toUpperCase(),
        picture: account.logo === null ? undefined : shopPictureUrl(account.logo),
        kind: account.kind,
        greeting: account.greeting,
        isVerified: account.verified,
    }
}
