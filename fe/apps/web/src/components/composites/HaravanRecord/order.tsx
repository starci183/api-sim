import { haravanSay, HARAVAN_UI } from "@/components/branches/HaravanScreen"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskSkinProps, HaravanStateOrder } from "@/modules/types"
import { HaravanRecordAct, HaravanRecordGoods, HaravanRecordHistory, HaravanRecordMoney } from "./cards"
import { HaravanRecordHead } from "./head"
import { HaravanRecordSide } from "./side"

/** The two columns of one order under its head. */
type HaravanRecordOrderProps = {
    readonly record: DeskSkinProps
    readonly order: HaravanStateOrder
    readonly now: number
    /** The one act that stands at the foot of a narrow frame. */
    readonly footId: string
    readonly onSoon: () => void
}

/** The page of one order. */
export const HaravanRecordOrder = (props: HaravanRecordOrderProps): ReactElement => {
    const { record, order } = props
    const t = haravanSay(record.props.desk)
    const { row } = record.props
    const state = record.props.desk.state?.vendor === "haravan" ? record.props.desk.state.data : null
    const jobs = row?.jobs ?? []
    const actOf = (id: string): ReactElement | null => {
        const job = jobs.find((each) => each.id === id)
        if (job === undefined || row === null) return null
        return (
            <HaravanRecordAct
                label={job.label}
                isDisabled={record.props.isPending}
                onPress={() => record.on.press(row.id, job)}
            />
        )
    }
    return (
        <Fragment reason="external: the simulated vendor's app">
            <HaravanRecordHead
                order={order}
                t={t}
                now={props.now}
                jobs={jobs.filter((job) => job.isDanger)}
                later={jobs.filter((job) => !job.isDanger && job.id !== props.footId)}
                onJob={(job) => record.on.press(row?.id ?? "", job)}
                onBack={record.on.back}
                onSoon={props.onSoon}
            />
            <div className={HARAVAN_UI.columns}>
                <div className={HARAVAN_UI.stack}>
                    <HaravanRecordGoods order={order} state={state} t={t} act={actOf("ship")} />
                    <HaravanRecordMoney order={order} t={t} act={actOf("payment")} />
                    <HaravanRecordHistory order={order} t={t} now={props.now} />
                </div>
                <HaravanRecordSide
                    order={order}
                    state={state}
                    buyer={row?.title ?? ""}
                    t={t}
                    act={actOf("confirm")}
                    onSoon={props.onSoon}
                />
            </div>
        </Fragment>
    )
}
