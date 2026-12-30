import "server-only"
import { getTranslations } from "next-intl/server"
import { vendorPreviewHref } from "@/modules/routes"
import type { PreviewFilling } from "@/modules/types"

/** The transfers one press sends: one that names an order, and one that names none. */
const AMOUNTS = { order: 150_000, plain: 50_000 } as const

/** What stands beside one of SePay's two screens: the customer's bank app, or the shop's list. */
const readSepay = async (current: "bank" | "shop"): Promise<PreviewFilling> => {
    const quick = await getTranslations("workbench.quick.sepay")
    const calls = await getTranslations("workbench.calls.sepay")
    const words = await getTranslations("phones.sepay")
    const href = vendorPreviewHref("sepay")
    const items = [
        { id: "bank", label: words("customerSide"), href },
        { id: "shop", label: words("shopSide"), href: `${href}/shop` },
    ]
    return {
        vendor: "sepay",
        isPersonless: current === "shop",
        screens: {
            title: current === "bank" ? words("customerSide") : words("shopSide"),
            label: words("sides"),
            items,
            current,
        },
        quick: [
            {
                id: "order",
                label: quick("order"),
                action: "transfers",
                body: { amount: AMOUNTS.order, content: quick("orderContent") },
            },
            {
                id: "plain",
                label: quick("plain"),
                action: "transfers",
                body: { amount: AMOUNTS.plain, content: quick("plainContent") },
            },
        ],
        calls: [
            { method: "GET", path: "/userapi/transactions", label: calls("transactions") },
            { method: "GET", path: "/userapi/bankaccounts", label: calls("accounts") },
            { method: "GET", path: "/", label: calls("read") },
        ],
    }
}

/** The customer's bank app. */
export const readSepayPreview = (): Promise<PreviewFilling> => readSepay("bank")

/** The shop's list of transfers. */
export const readSepayShopPreview = (): Promise<PreviewFilling> => readSepay("shop")
