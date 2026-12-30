"use client"

import { useTranslations } from "next-intl"
import { SETUP_SECTIONS, shopPictureUrl, type VendorId } from "@/modules/config"
import type { VendorAccount } from "@/modules/types"
import { useShops } from "./useShops"

/** How many people follow the sample shop, the same number the vendors' own data starts with. */
const SAMPLE_FOLLOWERS = 128

/** What one vendor shows of the shop on screen; the sample shop until the shops are read. */
export const useVendorAccount = (vendor: VendorId): VendorAccount => {
    const t = useTranslations("preview.account")
    const { shop, isOnly } = useShops()
    // the vendors whose tab sets out a profile are those whose screens draw one
    const account = SETUP_SECTIONS[vendor].length === 0 ? undefined : shop?.places[vendor]
    if (account === undefined) {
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
        handle: account.fields.handle ?? "",
        logo: account.logo === null ? null : shopPictureUrl(account.logo),
        cover: account.cover === null ? null : shopPictureUrl(account.cover),
    }
}
