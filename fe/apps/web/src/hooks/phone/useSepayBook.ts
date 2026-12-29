"use client"

import { useFormatter, useNow } from "next-intl"
import { usePhoneWorld, useShops, useSimulatedNow } from "@/hooks/sim"
import { useShopScopeStore } from "@/hooks/zustand/shop-scope"
import { sepayBookOf, type SepayStateTransfer } from "@/modules/vendor-state"
import type { Shop, ShopBankAccount } from "@/modules/types"

/** The shop's bank accounts and what SePay has seen on them. */
export interface SepayBook {
    readonly isDown: boolean
    readonly personId: string
    readonly person: string
    readonly shop: Shop | undefined
    readonly account: ShopBankAccount | undefined
    readonly choose: (accountId: string) => void
    /** The newest first; nothing until they are read. */
    readonly transfers: ReadonlyArray<SepayStateTransfer> | undefined
    readonly numberOf: (accountId: string) => string
    readonly clock: string
    /** Now, by the time of api-sim, as it is kept. */
    readonly instant: () => string
    readonly money: (amount: number) => string
    readonly ago: (at: string) => string
    readonly when: (at: string) => string
    /** Sends one transfer to the chosen account, and says whether it was done. */
    readonly transfer: (amount: number, content: string) => Promise<boolean>
}

/** Reads and writes SePay for the shop on screen. */
export const useSepayBook = (): SepayBook => {
    const format = useFormatter()
    const now = useNow({ updateInterval: 30_000 })
    const instant = useSimulatedNow(true)
    const world = usePhoneWorld("sepay", true)
    const { shop } = useShops()
    const picked = useShopScopeStore((scope) => scope.account)
    const choose = useShopScopeStore((scope) => scope.chooseAccount)
    const account = shop?.bankAccounts.find((each) => each.id === picked) ?? shop?.bankAccounts[0]
    const book = sepayBookOf(world.state)
    return {
        isDown: world.isDown,
        personId: world.personId,
        person: world.person,
        instant: () => new Date(instant ?? Date.now()).toISOString(),
        shop,
        account,
        choose,
        transfers: book?.transactions,
        numberOf: (id) => book?.accounts.find((each) => each.id === id)?.accountNumber ?? "",
        clock: world.now,
        money: (amount) => format.number(amount, { style: "currency", currency: "VND" }),
        ago: (at) => format.relativeTime(new Date(at), new Date(Math.max(now.getTime(), Date.parse(at)))),
        when: world.timeOf,
        transfer: (amount, content) => {
            const target = book?.accounts.find((each) => each.accountNumber === account?.number)
            // without a match the connection's own first account is paid
            const to = target === undefined ? {} : { accountId: target.id }
            return world.run("transfers", { amount, content, ...to })
        },
    }
}
