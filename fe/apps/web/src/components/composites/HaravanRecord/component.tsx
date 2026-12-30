import { HaravanBadge } from "@/components/leaves/HaravanBadge"
import { HaravanButton } from "@/components/leaves/HaravanButton"
import { HaravanGlyph } from "@/components/leaves/HaravanGlyph"
import { HARAVAN_UI } from "@/modules/config"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import type { DeskRow, DeskWords, DeskSkinProps, HaravanStateOrder } from "@/modules/types"
import { haravanSay } from "@/components/branches/HaravanScreen"
import {
    HaravanCardsAct,
    HaravanCardsGoods,
    HaravanCardsHistory,
    HaravanCardsMoney,
    HaravanCardsSide,
} from "@/components/branches/HaravanCards"
import { HaravanRecordHead } from "@/components/branches/HaravanRecordHead"

/** A customer or a product: its name, what is known of it and what can be done. */
type HaravanRecordFactsProps = {
    readonly row: DeskRow
    readonly t: DeskWords
    readonly jobs: ReactNode
    readonly onBack: () => void
}

/** The page of a record that is not an order. */
export const HaravanRecordFacts = (props: HaravanRecordFactsProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <div className={HARAVAN_UI.head}>
            <HaravanButton
                label={props.t("back")}
                glyph={<HaravanGlyph name="back" size={16} />}
                onPress={props.onBack}
            />
            <h3>{props.row.title}</h3>
            <HaravanBadge tone={props.row.tone} label={props.row.status} />
        </div>
        <div className={HARAVAN_UI.card}>
            {props.row.facts.map((fact) => (
                <span key={fact.id} className={HARAVAN_UI.line}>
                    <span className={HARAVAN_UI.grow}>{fact.term}</span>
                    <span>{fact.description}</span>
                </span>
            ))}
            <span className={HARAVAN_UI.footer}>{props.jobs}</span>
        </div>
    </Fragment>
)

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
            <HaravanCardsAct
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
                    <HaravanCardsGoods order={order} state={state} t={t} act={actOf("ship")} />
                    <HaravanCardsMoney order={order} t={t} act={actOf("payment")} />
                    <HaravanCardsHistory order={order} t={t} now={props.now} />
                </div>
                <HaravanCardsSide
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
