"use client"

import { useFormatter, useNow } from "next-intl"
import { useState } from "react"
import { usePhoneWorld, useShop } from "@/hooks/sim"
import { sepayBookOf, type SepayStateTransfer } from "@/modules/vendor-state"
import type { Shop, ShopBankAccount } from "@/modules/types"

/** The shop's bank accounts and what SePay has seen on them. */
export interface SepayBook {
    readonly isDown: boolean
    readonly person: string
    readonly shop: Shop | undefined
    readonly account: ShopBankAccount | undefined
    readonly choose: (accountId: string) => void
    /** The newest first; nothing until they are read. */
    readonly transfers: ReadonlyArray<SepayStateTransfer> | undefined
    readonly numberOf: (accountId: string) => string
    readonly clock: string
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
    const world = usePhoneWorld("sepay", true)
    const { shop } = useShop()
    const [accountId, setAccountId] = useState("")
    const account = shop?.bankAccounts.find((each) => each.id === accountId) ?? shop?.bankAccounts[0]
    const book = sepayBookOf(world.state)
    return {
        isDown: world.isDown,
        person: world.person,
        shop,
        account,
        choose: setAccountId,
        transfers: book?.transactions,
        numberOf: (id) => book?.accounts.find((each) => each.id === id)?.accountNumber ?? "",
        clock: world.now,
        money: (amount) => format.number(amount, { style: "currency", currency: "VND" }),
        ago: (at) => format.relativeTime(new Date(at), new Date(Math.max(now.getTime(), Date.parse(at)))),
        when: world.timeOf,
        transfer: (amount, content) => {
            const target = book?.accounts.find((each) => each.accountNumber === account?.number)
            if (target === undefined) return Promise.resolve(false)
            return world.run("transfers", { amount, content, accountId: target.id })
        },
    }
}
