"use client"

import { useTranslations } from "next-intl"
import { useDeleteSimShopSwr, usePatchSimShopSwr, usePostSimShopSwr } from "@/hooks/swr"
import { useShopScopeStore } from "@/hooks/zustand/shop-scope"
import type { ShopChange, SimulationProblem } from "@/modules/types"
import { toProblem } from "./sim.shared"
import { useShops } from "./useShops"
import { useSimulationWrite } from "./useSimulationWrite"

/** The writes to the shops; each answers whether the server took it. */
export interface ShopCommands {
    /** Makes a shop and shows it. */
    readonly create: (name: string) => Promise<boolean>
    /** A failure is also handed to `refused`, for a form that says it at its field. */
    readonly change: (
        id: string,
        change: ShopChange,
        refused?: (problem: SimulationProblem) => void,
    ) => Promise<boolean>
    readonly remove: (id: string) => Promise<boolean>
    readonly isPending: boolean
}

/** Adds, changes and deletes shops, saying when it did not work, and reads the list again. */
export const useShopCommands = (): ShopCommands => {
    const t = useTranslations("app.shop.toast")
    const { reload } = useShops()
    const choose = useShopScopeStore((state) => state.choose)
    const post = usePostSimShopSwr()
    const patch = usePatchSimShopSwr()
    const remove = useDeleteSimShopSwr()
    const write = useSimulationWrite()
    return {
        create: async (name) => {
            const made = await write({
                vendor: null,
                run: () => post.trigger(name),
                failed: t("createFailed"),
                done: t("created"),
            })
            // the list first: a shop that it does not hold yet would give way to the first one
            await reload()
            if (made !== undefined) choose(made.id)
            return made !== undefined
        },
        change: async (id, change, refused) => {
            const done = await write({
                vendor: null,
                // the list is read again before the word "saved": a row never shows the old value beside it
                run: async () => {
                    const shop = await patch.trigger({ id, change }).catch((error: unknown) => {
                        const problem = toProblem(error)
                        if (problem !== null) refused?.(problem)
                        throw error
                    })
                    await reload()
                    return shop
                },
                failed: t("changeFailed"),
                done: t("changed"),
            })
            return done !== undefined
        },
        remove: async (id) => {
            const done = await write({
                vendor: null,
                run: () => remove.trigger(id).then(() => true),
                failed: t("removeFailed"),
                done: t("removed"),
            })
            void reload()
            return done === true
        },
        isPending: post.isMutating || patch.isMutating || remove.isMutating,
    }
}
