"use client"

import type { VendorId } from "@/modules/config"
import type { Shop, ShopPlaceChange, SimulationProblem } from "@/modules/types"
import { banksWith, profileValueToSend, type SetupTarget, type SetupValues } from "@/modules/setup"
import { useShopCommands } from "./useShopCommands"
import { useVendorSettings } from "./useVendorSettings"

/** The writes of a tab; each says whether it was saved. */
export interface SetupWrite {
    readonly isPending: boolean
    readonly save: (
        target: SetupTarget,
        values: SetupValues,
        refused?: (problem: SimulationProblem) => void,
    ) => Promise<boolean>
    readonly setting: (key: string, value: string) => Promise<boolean>
    /** One value of the shop's account at the vendor. */
    readonly declared: (
        change: ShopPlaceChange,
        refused?: (problem: SimulationProblem) => void,
    ) => Promise<boolean>
    readonly removeBank: (id: string) => Promise<boolean>
}

/** Writes only this shop's value at this vendor. */
export const useSetupWrite = (vendor: VendorId, shop: Shop | undefined): SetupWrite => {
    const commands = useShopCommands()
    const settings = useVendorSettings(vendor)
    const setting: SetupWrite["setting"] = (key, value) => settings.save({ values: { [key]: value } })
    const declared: SetupWrite["declared"] = (change, refused) =>
        shop === undefined
            ? Promise.resolve(false)
            : commands.change(shop.id, { places: { [vendor]: change } }, refused)
    return {
        declared,
        isPending: commands.isPending || settings.isPending,
        setting,
        removeBank: (id) =>
            shop === undefined
                ? Promise.resolve(false)
                : commands.change(shop.id, { bankAccounts: banksWith(shop, id, null) }),
        save: (target, values, refused) => {
            if (target.kind === "shown")
                return declared({ [target.field]: profileValueToSend(target.field, values.value) }, refused)
            if (target.kind === "field") return declared({ fields: { [target.field.key]: values.value.trim() } }, refused)
            if (target.kind === "webhook") return settings.save({ webhookUrl: values.value.trim() }, refused)
            if (target.kind === "setting") return setting(target.field.key, values.value)
            if (shop === undefined) return Promise.resolve(false)
            const holder = values.holder.trim()
            const entry = { bank: values.value, number: values.number, ...(holder === "" ? {} : { holder }) }
            return commands.change(shop.id, { bankAccounts: banksWith(shop, target.id, entry) })
        },
    }
}
