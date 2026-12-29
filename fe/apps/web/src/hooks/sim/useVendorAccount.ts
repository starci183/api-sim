"use client"

import { useTranslations } from "next-intl"
import { shopPictureUrl, type ShopPlace, type VendorId } from "@/modules/config"
import type { VendorAccount } from "@/modules/types"
import { useShops } from "./useShops"

/** How many people follow the sample shop, the same number the vendors' own data starts with. */
const SAMPLE_FOLLOWERS = 128

/** Where a vendor keeps a shop's profile; SePay keeps bank accounts instead. */
const PLACES: Readonly<Partial<Record<VendorId, ShopPlace>>> = {
    zalo: "zalo",
    meta: "facebook",
    tiktok: "tiktok",
    google: "google",
    telegram: "telegram",
}

/** What one vendor shows of the shop on screen; the sample shop until the shops are read. */
export const useVendorAccount = (vendor: VendorId): VendorAccount => {
    const t = useTranslations("preview.account")
    const place = PLACES[vendor]
    const { shop, isOnly } = useShops()
    const account = shop?.accounts[place ?? "zalo"]
    if (place === undefined || account === undefined) {
        return {
            // a tab opened for one shop shows no other name while that one is not read, or does not exist
            name: isOnly ? "" : t("name"),
            logo: null,
            cover: null,
            kind: t("kind"),
            description: "",
            greeting: t("greeting"),
            phone: "",
            address: "",
            followers: SAMPLE_FOLLOWERS,
            // the sample account wears the mark where the vendor's chat shows one
            verified: vendor === "zalo",
            handle: "",
        }
    }
    return {
        ...account,
        logo: account.logo === null ? null : shopPictureUrl(account.logo),
        cover: account.cover === null ? null : shopPictureUrl(account.cover),
    }
}
