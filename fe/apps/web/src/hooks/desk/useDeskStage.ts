"use client"

import { useTranslations } from "next-intl"
import { useCurrentProfile, usePhoneWorld, useSimulatedNow, useVendorAct } from "@/hooks/sim"
import { useDeskPickStore } from "@/hooks/zustand/desk-pick"
import { useDeskPlaceStore } from "@/hooks/zustand/desk-place"
import type { VendorId } from "@/modules/config"
import { goToPage, openKind, openRow, screenOf, startPlace, stepBack, waitFor } from "@/modules/desk"
import type { DeskJob, DeskPlace, DeskSkin, DeskSkinActions, DeskSkinScreen, DeskSkinView } from "@/modules/types"
import { useDesk } from "./useDesk"

/** A vendor's own look as its frame reads it. */
export interface DeskStageRead {
    readonly screen: DeskSkinScreen
    /** Null while the records are read, and when they could not be. */
    readonly view: DeskSkinView | null
    readonly on: DeskSkinActions
    /** The clock of the played phone. */
    readonly now: string
    /** Changes whenever another screen comes in; null before the first move. */
    readonly moveKey: string | null
}

/** Where the reader stands in a skin, over the shared desk's records, jobs and forms. */
export const useDeskStage = (vendor: VendorId, skin: DeskSkin | undefined, start?: string): DeskStageRead => {
    const t = useTranslations("workbench.desk")
    const desk = useDesk(vendor)
    const act = useVendorAct(vendor)
    const world = usePhoneWorld(vendor, true)
    const pick = useDeskPickStore((state) => state.pick)
    const { profile } = useCurrentProfile()
    const moment = useSimulatedNow()
    const key = `${vendor}:${start ?? ""}`
    const kept = useDeskPlaceStore((state) => state.places[key])
    const keep = useDeskPlaceStore((state) => state.keep)
    const held = useDeskPlaceStore((state) => state.kept[key])
    const hold = useDeskPlaceStore((state) => state.hold)
    const place = kept ?? startPlace(start ?? skin?.start)
    const setPlace = (move: (was: DeskPlace) => DeskPlace): void =>
        keep(key, move(useDeskPlaceStore.getState().places[key] ?? place))
    const data = "items" in desk.slot ? desk.slot.items : undefined
    const kind = data?.kinds.find((each) => each.id === place.kindId) ?? data?.kinds[0]
    const row = kind?.rows.find((each) => each.id === (place.waiting?.rowId ?? place.rowId)) ?? null
    const screen = screenOf(place, kind?.rows.length ?? 0, row !== null)
    const asksFirst = skin?.asksFirst ?? ((job: DeskJob) => job.isDanger)
    const ask = (actionId: string, values: Readonly<Record<string, string>>): void => pick({ vendor, actionId, values })
    return {
        screen,
        now: world.now,
        moveKey: place.isMoved ? [place.page ?? screen, kind?.id, row?.id].join(":") : null,
        view:
            data === undefined || kind === undefined
                ? null
                : {
                      playedId: profile?.id ?? "",
                      desk: data,
                      say: desk.say,
                      page: place.page,
                      kind,
                      row,
                      job: place.waiting?.job ?? null,
                      form: "items" in act.slot ? (act.slot.items ?? null) : null,
                      newRowIds: desk.newRowIds,
                      isPending: desk.isPending || act.isPending,
                      failed: desk.failed,
                      moment,
                      kept: held ?? {},
                  },
        on: {
            keep: (name, value) => hold(key, name, value),
            go: (pageId) => setPlace((was) => goToPage(was, pageId)),
            openKind: (kindId) => setPlace((was) => openKind(was, kindId)),
            openRow: (rowId) => setPlace((was) => openRow(was, rowId)),
            press: (rowId, job) => {
                if (job.ask !== null) ask(job.ask.actionId, job.ask.values)
                else if (!asksFirst(job)) return void desk.press(rowId, job)
                setPlace((was) => waitFor(was, rowId, job))
            },
            ask: (actionId, values) => {
                ask(actionId, values)
                const job = { id: actionId, label: "", isDanger: false, run: null, ask: { actionId, values } }
                setPlace((was) => waitFor(was, was.rowId, job))
            },
            confirm: () => {
                const { waiting } = place
                if (waiting !== null) void desk.press(waiting.rowId, waiting.job)
                setPlace(stepBack)
            },
            change: act.change,
            submit: async (run) => {
                if (run !== undefined) {
                    const job = { id: run.action, label: t("send"), isDanger: false, run, ask: null }
                    return desk.press("", job)
                }
                return act.sendAndTell()
            },
            back: () => setPlace(stepBack),
        },
    }
}
