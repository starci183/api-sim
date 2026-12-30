import { haravanLogo, haravanSay, haravanWaiting, HaravanScreen } from "@/components/branches/HaravanScreen"
import { HaravanButton } from "@/components/leaves/HaravanButton"
import { HARAVAN_UI } from "@/modules/config"
import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import type { DeskJob, DeskSkinProps } from "@/modules/types"
import { HaravanRecordFacts, HaravanRecordOrder } from "./component"

type HaravanRecordProps = DeskSkinProps

/** One record with what can be done with it now; in a narrow frame the acts stand in a bar at the foot. */
export const HaravanRecord = (props: HaravanRecordProps): ReactElement => {
    const t = haravanSay(props.props.desk)
    const { row } = props.props
    const [presses, setPresses] = useState(0)
    const soon = (): void => setPresses((count) => count + 1)
    const state = props.props.desk.state?.vendor === "haravan" ? props.props.desk.state.data : null
    const order =
        props.props.kind.id === "orders" ? state?.orders.find((each) => String(each.id) === row?.id) : undefined
    const [now, setNow] = useState(() => Date.now())
    const button = (job: DeskJob, rowId: string): ReactElement => (
        <HaravanButton
            key={job.id}
            label={job.label}
            look={job.isDanger ? "danger" : "primary"}
            isDisabled={props.props.isPending}
            onPress={() => {
                setNow(Date.now())
                props.on.press(rowId, job)
            }}
        />
    )
    // an order shows one act at the foot, the next step; another record shows all it has
    const jobs = row?.jobs ?? []
    const nextId = ["confirm", "payment", "ship"].find((id) => jobs.some((job) => job.id === id)) ?? ""
    const atFoot = order === undefined ? jobs : jobs.filter((job) => job.id === nextId)
    const body =
        row === null ? null : (
            <Fragment reason="external: the simulated vendor's app">
                {order === undefined ? (
                    <HaravanRecordFacts
                        row={row}
                        t={t}
                        jobs={row.jobs.map((job) => button(job, row.id))}
                        onBack={props.on.back}
                    />
                ) : (
                    <HaravanRecordOrder record={props} order={order} now={now} footId={nextId} onSoon={soon} />
                )}
                {props.props.failed === null ? null : <p className={HARAVAN_UI.toast}>{props.props.failed.label}</p>}
                {presses === 0 ? null : (
                    <p key={presses} className={HARAVAN_UI.toast}>
                        {t("soon")}
                    </p>
                )}
                {atFoot.length === 0 ? null : (
                    <span className={HARAVAN_UI.jobs}>{atFoot.map((job) => button(job, row.id))}</span>
                )}
            </Fragment>
        )
    return (
        <HaravanScreen
            say={t}
            shop={props.props.desk.organization}
            logo={haravanLogo(props.props.desk)}
            current={props.props.kind.id}
            waiting={haravanWaiting(props.props.desk)}
            {...(order === undefined ? {} : { crumb: `${t("rail.orders")} / ${order.name}` })}
            onOpen={props.on.openKind}
            body={body}
        />
    )
}
