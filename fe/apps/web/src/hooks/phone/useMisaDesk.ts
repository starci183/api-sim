"use client"

import { useFormatter, useTranslations } from "next-intl"
import { useShops, useVendorView } from "@/hooks/sim"
import type { MisaDeskRow } from "@/modules/types"
import { misaRequestsOf, type MisaStateRequest } from "@/modules/vendor-state"
import { useArrivals } from "./useArrivals"

/** The voucher types the desk has a name for. */
const NAMED_TYPES = ["1", "5", "11", "13", "20"] as const

const typeKey = (voucherType: number): (typeof NAMED_TYPES)[number] | "other" =>
    NAMED_TYPES.find((each) => each === String(voucherType)) ?? "other"

const TONES: Readonly<Record<number, MisaDeskRow["tone"]>> = { 1: "success", 3: "danger" }

const statusKey = (status: number): "booked" | "failed" | "open" => {
    if (status === 1) return "booked"
    return status === 3 ? "failed" : "open"
}

/** What the desk of vouchers holds. */
export interface MisaDeskRead {
    readonly rows: ReadonlyArray<MisaDeskRow>
    /** The row has moved in; it does not move again. */
    readonly settle: (id: string) => void
}

/** The vouchers the app sent to MISA AMIS for the shop on screen, the newest first. */
export const useMisaDesk = (): MisaDeskRead => {
    const t = useTranslations("workbench.desk.misa")
    const format = useFormatter()
    const { shop } = useShops()
    const { view } = useVendorView("misa")
    const requests = misaRequestsOf(view?.state)
    const arrivals = useArrivals(
        shop?.id ?? "",
        requests?.map((request) => request.id),
    )
    const rowOf = (request: MisaStateRequest): MisaDeskRow => {
        const sent = format.dateTime(new Date(request.createdAt), { dateStyle: "short", timeStyle: "short" })
        const booked = request.refNoFinance === "" ? "" : t("number", { number: request.refNoFinance })
        const amount =
            request.amount === null ? "" : format.number(request.amount, { style: "currency", currency: "VND" })
        return {
            id: request.id,
            title: t("title", { type: t(`types.${typeKey(request.voucherType)}`), number: request.orgRefNo }),
            detail: amount === "" ? sent : t("detail", { amount, time: sent }),
            outcome: request.status === 3 ? request.errorMessage : booked,
            status: t(`status.${statusKey(request.status)}`),
            tone: TONES[request.status] ?? "warning",
            isNew: arrivals.isNew(request.id),
        }
    }
    return { rows: (requests ?? []).map((request) => rowOf(request)), settle: arrivals.settle }
}
