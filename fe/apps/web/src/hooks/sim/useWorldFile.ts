"use client"

import { useTranslations } from "next-intl"
import { useState } from "react"
import { useSWRConfig } from "swr"
import { usePostSimWorldSaveSwr, usePostSimWorldCheckSwr, usePostSimWorldSwr } from "@/hooks/swr"
import { WORLD_FILE_BYTES } from "@/modules/config"
import { saveFile } from "@/modules/download"
import type { WorldProblem, WorldReport } from "@/modules/types"
import { useSimulationWrite } from "./useSimulationWrite"
import { useShops } from "./useShops"

/** The file a person picked, as far as it was read. */
export type PickedWorld =
    | { readonly kind: "none" }
    | { readonly kind: "unreadable"; readonly reason: "size" | "json" }
    | { readonly kind: "checked"; readonly name: string; readonly file: unknown; readonly report: WorldReport }

/** Reading a world file, loading it and saving the present state as one. */
export interface WorldFileCommands {
    readonly picked: PickedWorld
    readonly pick: (file: File) => Promise<void>
    readonly drop: () => void
    /** Loads the checked file in place of everything; answers whether it was taken. */
    readonly load: () => Promise<boolean>
    readonly save: (withKeys: boolean) => Promise<boolean>
    readonly isPending: boolean
    readonly problems: ReadonlyArray<WorldProblem>
}

/** The text of a file read as JSON, or nothing when it is none. */
const readJson = (text: string): unknown => {
    try {
        const content: unknown = JSON.parse(text)
        return content
    } catch {
        return undefined
    }
}

const NO_PROBLEMS: ReadonlyArray<WorldProblem> = []

/** Checks a file before anything is loaded; a load replaces everything, so every read is made anew after it. */
export const useWorldFile = (): WorldFileCommands => {
    const t = useTranslations("app.shop.toast")
    const { mutate } = useSWRConfig()
    const { reload } = useShops()
    const check = usePostSimWorldCheckSwr()
    const send = usePostSimWorldSwr()
    const world = usePostSimWorldSaveSwr()
    const write = useSimulationWrite()
    const [picked, setPicked] = useState<PickedWorld>({ kind: "none" })
    return {
        picked,
        pick: async (file) => {
            if (file.size > WORLD_FILE_BYTES) return setPicked({ kind: "unreadable", reason: "size" })
            const content = readJson(await file.text())
            if (content === undefined) return setPicked({ kind: "unreadable", reason: "json" })
            const report = await write({ vendor: null, run: () => check.trigger(content), failed: t("checkFailed") })
            if (report !== undefined) setPicked({ kind: "checked", name: file.name, file: content, report })
        },
        drop: () => setPicked({ kind: "none" }),
        load: async () => {
            if (picked.kind !== "checked") return false
            const report = await write({
                vendor: null,
                run: () => send.trigger(picked.file),
                failed: t("loadFailed"),
                done: t("loaded"),
            })
            void reload()
            await mutate(() => true)
            if (report !== undefined) setPicked({ kind: "none" })
            return report !== undefined
        },
        save: async (withKeys) => {
            const content = await write({ vendor: null, run: () => world.trigger(withKeys), failed: t("saveFailed") })
            if (content === undefined) return false
            saveFile("api-sim-world.json", JSON.stringify(content, null, 2), "application/json")
            return true
        },
        isPending: check.isMutating || send.isMutating || world.isMutating,
        problems: picked.kind === "checked" ? picked.report.problems : NO_PROBLEMS,
    }
}
