"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useWorldFile, useWorldProblemWords } from "@/hooks/sim"
import { useShopDialogStore } from "@/hooks/zustand/shop-dialog"
import { ShopLoadDialogBase } from "./component"

/** Picks a world file, checks it, shows what is wrong in plain words, then loads it in place of everything. */
export const ShopLoadDialog = (): ReactElement => {
    const t = useTranslations("app.shop.load")
    const general = useTranslations("app.shop")
    const dialog = useShopDialogStore((state) => state.dialog)
    const close = useShopDialogStore((state) => state.close)
    const world = useWorldFile()
    const problemOf = useWorldProblemWords()
    const { picked } = world
    const leave = (): void => {
        world.drop()
        close()
    }
    const summaryOf = (): string => {
        if (picked.kind === "unreadable") return t(picked.reason === "size" ? "tooBig" : "notJson")
        if (picked.kind !== "checked") return ""
        const { report } = picked
        return report.ok
            ? t("summary", {
                  shops: report.shops.length,
                  people: report.people,
                  posts: report.posts,
                  conversations: report.conversations,
                  transactions: report.transactions,
              })
            : t("broken", { count: report.problems.length })
    }
    return (
        <ShopLoadDialogBase
            props={{
                isOpen: dialog === "load",
                title: t("title"),
                description: t("description"),
                pick: t("pick"),
                pickLabel: t("pickLabel"),
                load: t("load"),
                closeLabel: general("close"),
                chosen: picked.kind === "checked" ? picked.name : "",
                summary: summaryOf(),
                isGood: picked.kind === "checked" && picked.report.ok,
                problems: world.problems.map((each, index) => ({
                    id: String(index),
                    title: problemOf(each),
                    place: each.at,
                })),
                isPending: world.isPending,
            }}
            on={{
                pick: (file) => void world.pick(file),
                load: () => void world.load().then((done) => (done ? leave() : undefined)),
                close: leave,
            }}
        />
    )
}
