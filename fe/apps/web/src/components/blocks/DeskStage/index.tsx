"use client"

import { useTranslations } from "next-intl"
import { useState, type ReactElement } from "react"
import { useDesk } from "@/hooks/desk"
import { usePhoneWorld, useIsVendorDown, useVendorAct } from "@/hooks/sim"
import { useDeskPickStore } from "@/hooks/zustand/desk-pick"
import type { VendorId } from "@/modules/config"
import type { DeskJob, DeskSkinScreen } from "@/modules/types"
import { DeskStageBase } from "./component"
import { DESK_SKINS } from "./skins"

/** How full the played phone's battery is. */
const BATTERY = 82

/** The job that waits for input or for a yes, and the record it was pressed on; no record for a job of none. */
interface Waiting {
    readonly rowId: string
    readonly job: DeskJob
}

/** The vendor whose own look stands there. */
type DeskStageProps = { readonly vendor: VendorId }

const screenOf = (waiting: Waiting | null, rowCount: number, isOpen: boolean): DeskSkinScreen => {
    if (waiting !== null) return waiting.job.ask === null ? "dialog" : "form"
    if (rowCount === 0) return "empty"
    return isOpen ? "record" : "list"
}

/** A vendor's desk in its own look: which screen it is on. The records, the jobs and the forms are the shared desk's. */
export const DeskStage = (props: DeskStageProps): ReactElement | null => {
    const t = useTranslations("workbench.desk")
    const desk = useDesk(props.vendor)
    const act = useVendorAct(props.vendor)
    const world = usePhoneWorld(props.vendor, true)
    const isDown = useIsVendorDown(props.vendor)
    const pick = useDeskPickStore((state) => state.pick)
    const [kindId, setKindId] = useState("")
    const [rowId, setRowId] = useState("")
    const [waiting, setWaiting] = useState<Waiting | null>(null)
    const data = "items" in desk.slot ? desk.slot.items : undefined
    const kind = data?.kinds.find((each) => each.id === kindId) ?? data?.kinds[0]
    const skin = DESK_SKINS[props.vendor]
    if (isDown || skin === undefined) return null
    const row = kind?.rows.find((each) => each.id === (waiting?.rowId ?? rowId)) ?? null
    const asksFirst = skin.asksFirst ?? ((job: DeskJob) => job.isDanger)
    const ask = (actionId: string, values: Readonly<Record<string, string>>): void =>
        pick({ vendor: props.vendor, actionId, values })
    return (
        <DeskStageBase
            props={{
                skin,
                screen: screenOf(waiting, kind?.rows.length ?? 0, row !== null),
                view:
                    data === undefined || kind === undefined
                        ? null
                        : {
                              desk: data,
                              kind,
                              row,
                              job: waiting?.job ?? null,
                              form: "items" in act.slot ? (act.slot.items ?? null) : null,
                              newRowIds: desk.newRowIds,
                              isPending: desk.isPending || act.isPending,
                              failed: desk.failed,
                          },
                notice: t("nothing"),
                phone: { label: t("kinds"), clock: world.now, battery: BATTERY },
            }}
            on={{
                openKind: (id) => {
                    setKindId(id)
                    setRowId("")
                },
                openRow: setRowId,
                press: (id, job) => {
                    if (job.ask !== null) ask(job.ask.actionId, job.ask.values)
                    else if (!asksFirst(job)) return desk.press(id, job)
                    setWaiting({ rowId: id, job })
                },
                ask: (actionId, values) => {
                    ask(actionId, values)
                    setWaiting({
                        rowId: "",
                        job: { id: actionId, label: "", isDanger: false, run: null, ask: { actionId, values } },
                    })
                },
                confirm: () => {
                    if (waiting !== null) desk.press(waiting.rowId, waiting.job)
                    setWaiting(null)
                },
                change: act.change,
                submit: act.send,
                back: () => {
                    if (waiting === null) setRowId("")
                    else setWaiting(null)
                },
            }}
        />
    )
}
