"use client"

import { useTranslations } from "next-intl"
import { useState } from "react"
import { useArrivals } from "@/hooks/phone"
import { useGetSimVendorViewSwr, usePostSimActionSwr } from "@/hooks/swr"
import { mapSlot, slotOfSwr } from "@/hooks/slot"
import { useDeskPickStore } from "@/hooks/zustand/desk-pick"
import { usePreviewPaneStore } from "@/hooks/zustand/preview-pane"
import type { VendorId } from "@/modules/config"
import { DESKS } from "@/modules/desk"
import type { DataSlot, DeskData, DeskJob, DeskWords } from "@/modules/types"
import { useIsPhone, useSimulationWrite } from "@/hooks/sim"

/** The job that could not be done, on the row it was pressed on. */
interface FailedJob {
    readonly rowId: string
    readonly label: string
}

/** The desk of a vendor as a screen reads it. */
export interface DeskRead {
    readonly slot: DataSlot<DeskData>
    /** The rows that arrived while the reader was looking. */
    readonly newRowIds: ReadonlyArray<string>
    readonly isPending: boolean
    readonly failed: FailedJob | null
    readonly press: (rowId: string, job: DeskJob) => void
    readonly reload: () => void
}

const EMPTY: DeskData = { title: "", organization: "", kinds: [] }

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
    const [failed, setFailed] = useState<FailedJob | null>(null)
    const desk = DESKS[vendor]?.(read.data?.state, words) ?? EMPTY
    const ids = read.data === undefined ? undefined : desk.kinds.flatMap((kind) => kind.rows.map((row) => row.id))
    const isNew = useArrivals(vendor, ids)
    const press = async (rowId: string, job: DeskJob): Promise<void> => {
        setFailed(null)
        if (job.ask !== null) {
            pick({ vendor, actionId: job.ask.actionId, values: job.ask.values })
            // on a phone the form is behind the side drawer; beside the desk it stands already
            if (isPhone) open("cast")
            return
        }
        if (job.run === null) return
        const { action, body } = job.run
        const outcome = await write({
            run: () => post.trigger({ path: `/_sim/${vendor}/${action}`, body }),
            failed: t("failed", { job: job.label }),
        })
        if (outcome === undefined) setFailed({ rowId, label: t("failed", { job: job.label }) })
        await read.mutate()
    }
    return {
        slot: mapSlot(slotOfSwr(read), () => desk),
        newRowIds: (ids ?? []).filter((id) => isNew(id)),
        isPending: post.isMutating,
        failed,
        press: (rowId, job) => void press(rowId, job),
        reload: () => void read.mutate(),
    }
}
