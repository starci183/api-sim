"use client"

import { useTranslations } from "next-intl"
import type { VendorId } from "@/modules/config"
import type { VendorAccount } from "@/modules/types"

/** How many people follow the sample shop, the same number the vendors' own data starts with. */
const SAMPLE_FOLLOWERS = 128

/** What one vendor shows of the shop on screen. There is one shop until several can be set up, and every vendor shows it alike. */
export const useVendorAccount = (vendor: VendorId): VendorAccount => {
    const t = useTranslations("preview.account")
    return {
        name: t("name"),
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
