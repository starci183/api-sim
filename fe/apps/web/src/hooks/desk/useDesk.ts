"use client"

import { useTranslations } from "next-intl"
import { useState } from "react"
import { useArrivals } from "@/hooks/phone"
import { useGetSimVendorViewSwr, usePostSimActionSwr } from "@/hooks/swr"
import { mapSlot, slotOfSwr } from "@/hooks/slot"
import { useDeskPickStore } from "@/hooks/zustand/desk-pick"
import { usePreviewPaneStore } from "@/hooks/zustand/preview-pane"
import { useShopScope } from "@/hooks/zustand/shop-scope"
import type { VendorId } from "@/modules/config"
import { DESKS } from "@/modules/desk"
import type { DataSlot, DeskData, DeskFailure, DeskJob, DeskWords } from "@/modules/types"
import { useIsPhone, useSimulationWrite } from "@/hooks/sim"

/** The desk of a vendor as a screen reads it. */
export interface DeskRead {
    readonly slot: DataSlot<DeskData>
    /** The vendor's words, for the screens of its own skin. */
    readonly say: DeskWords
    /** The rows that arrived while the reader was looking. */
    readonly newRowIds: ReadonlyArray<string>
    readonly isPending: boolean
    readonly failed: DeskFailure | null
    /** Runs a job; resolves false when it could not be done. */
    readonly press: (rowId: string, job: DeskJob) => Promise<boolean>
    readonly reload: () => void
}

const EMPTY: DeskData = { state: null, title: "", organization: "", address: "", kinds: [] }

/** The records of one vendor at the chosen shop, and the jobs of their rows. */
export const useDesk = (vendor: VendorId): DeskRead => {
    const t = useTranslations(`workbench.desk.${vendor}`)
    const isPhone = useIsPhone()
    const words: DeskWords = (key, values) => t(key, values)
    const read = useGetSimVendorViewSwr(vendor, true)
    const post = usePostSimActionSwr()
    const write = useSimulationWrite()
    const pick = useDeskPickStore((state) => state.pick)
    const open = usePreviewPaneStore((state) => state.open)
    const { shop } = useShopScope()
    const [failed, setFailed] = useState<DeskFailure | null>(null)
    const desk = DESKS[vendor]?.(read.data?.state, words) ?? EMPTY
    const ids = read.data === undefined ? undefined : desk.kinds.flatMap((kind) => kind.rows.map((row) => row.id))
    const { isNew } = useArrivals(`${vendor}:${shop}`, ids)
    const press = async (rowId: string, job: DeskJob): Promise<boolean> => {
        setFailed(null)
        if (job.ask !== null) {
            pick({ vendor, actionId: job.ask.actionId, values: job.ask.values })
            // on a phone the form is behind the side drawer; beside the desk it stands already
            if (isPhone) open("cast")
            return true
        }
        if (job.run === null) return false
        const { action, body } = job.run
        const outcome = await write({
            vendor,
            run: () => post.trigger({ path: `/_sim/${vendor}/${action}`, body }),
            failed: t("failed", { job: job.label }),
        })
        if (outcome === undefined) setFailed({ rowId, label: t("failed", { job: job.label }) })
        await read.mutate()
        return outcome !== undefined
    }
    return {
        slot: mapSlot(slotOfSwr(read), () => desk),
        say: words,
        newRowIds: (ids ?? []).filter((id) => isNew(id)),
        isPending: post.isMutating,
        failed,
        press,
        reload: () => void read.mutate(),
    }
}
