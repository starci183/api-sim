"use client"

import { useTranslations } from "next-intl"
import { useState, type ReactElement } from "react"
import { useArrivals, useSepayBook } from "@/hooks/phone"
import { SepayListPhoneBase, type SepayRow } from "./component"

/** How full the battery of the phone is, in percent. */
const BATTERY = 73

/** The transfers SePay has seen for the shop, live. */
export const SepayListPhone = (): ReactElement | null => {
    const t = useTranslations("phones.sepay")
    const book = useSepayBook()
    const [openId, setOpenId] = useState<number>()
    const arrivals = useArrivals(
        `${book.shop?.id ?? ""}/${book.account?.id ?? ""}`,
        book.transfers?.map((each) => String(each.id)),
    )
    const transfers = book.transfers ?? []
    const moneyIn = transfers.reduce((sum, each) => sum + each.amountIn, 0)
    const moneyOut = transfers.reduce((sum, each) => sum + each.amountOut, 0)
    const signed = (amount: number): string => `${amount < 0 ? "-" : "+"}${book.money(Math.abs(amount))}`
    const rows: ReadonlyArray<SepayRow> = transfers.map((each) => {
        const account = book.shop?.bankAccounts.find((bank) => bank.number === book.numberOf(each.accountId))
        return {
            id: each.id,
            isNew: arrivals.isNew(String(each.id)),
            account: [account?.bank, book.numberOf(each.accountId), account?.holder].filter(Boolean).join(" · "),
            initials: (account?.holder ?? "")
                .split(" ")
                .slice(0, 2)
                .map((word) => word[0] ?? "")
                .join(""),
            amount: each.amountOut > 0 ? `-${book.money(each.amountOut)}` : `+${book.money(each.amountIn)}`,
            isOut: each.amountOut > 0,
            content: each.content,
            ago: book.ago(each.at),
            when: book.when(each.at),
            reference: each.reference,
            balance: book.money(each.accumulated),
        }
    })
    if (book.isDown) return null
    return (
        <SepayListPhoneBase
            props={{
                screen: { label: t("label"), clock: book.clock, battery: BATTERY },
                isLoading: book.transfers === undefined,
                moneyIn: signed(moneyIn),
                moneyOut: `-${book.money(moneyOut)}`,
                difference: signed(moneyIn - moneyOut),
                rows,
                open: rows.find((row) => row.id === openId),
                words: {
                    name: t("name"),
                    back: t("back"),
                    title: t("title"),
                    difference: t("difference"),
                    count: t("count", { count: rows.length }),
                    empty: t("empty"),
                    detail: t("detail"),
                    account: t("account"),
                    content: t("content"),
                    time: t("time"),
                    reference: t("reference"),
                    balance: t("balance"),
                    loading: t("loading"),
                },
            }}
            on={{ open: setOpenId, close: () => setOpenId(undefined), settle: (id) => arrivals.settle(String(id)) }}
        />
    )
}
