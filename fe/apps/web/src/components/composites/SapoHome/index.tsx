import {
    sapoMoney,
    sapoSay,
    SapoButton,
    SapoScreen,
    SAPO_UI,
    SapoTabs,
    sapoLogo,
} from "@/components/branches/SapoScreen"
import { Avatar, Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { sapoDay, type SapoDay as Day } from "./day"
import type { DeskSkinProps, DeskWords } from "@/modules/types"
import { SapoChart } from "./chart"

type FiguresProps = { readonly day: Day; readonly t: DeskWords }

const Figures = ({ day, t }: FiguresProps): ReactElement => {
    const cards = [
        ["orders", String(day.orders)],
        ["average", sapoMoney(t, day.average)],
        ["items", String(day.items)],
    ] as const
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={SAPO_UI.blue}>
                <span>{t("revenue")}</span>
                <b className={SAPO_UI.big}>{sapoMoney(t, day.revenue)}</b>
            </div>
            <div className={SAPO_UI.cards}>
                {cards.map(([word, value]) => (
                    <span key={word} className={SAPO_UI.card}>
                        <span className={SAPO_UI.muted}>{t(word)}</span>
                        <b>{value}</b>
                    </span>
                ))}
            </div>
            <SapoChart points={day.points} />
        </Fragment>
    )
}

type WaitingProps = FiguresProps & { readonly onOpen: () => void }

const Waiting = ({ day, onOpen, t }: WaitingProps): ReactElement => {
    const rows = [
        ["toPay", day.unpaid],
        ["toApprove", day.unapproved],
        ["toShip", day.waiting],
    ] as const
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={SAPO_UI.section}>
                <b>{t("waiting")}</b>
                {rows.map(([word, count]) => (
                    <button key={word} type="button" className={SAPO_UI.item} onClick={onOpen}>
                        <span className={SAPO_UI.grow}>{t(word)}</span>
                        <b>{count}</b>
                    </button>
                ))}
            </div>
        </Fragment>
    )
}

type SapoHomeProps = DeskSkinProps

/** Sapo's overview: the figures of the shop's day, two quick actions and what waits. */
export const SapoHome = (props: SapoHomeProps): ReactElement => {
    const t = sapoSay(props.props.desk)
    const state = props.props.desk.state?.vendor === "sapo" ? props.props.desk.state.data : null
    const day = sapoDay(state, new Date())
    const orders = (): void => props.on.openKind("orders")
    return (
        <Fragment reason="external: the simulated vendor's app">
            <SapoScreen
                title={props.props.desk.organization}
                left={
                    <Avatar
                        name={props.props.desk.organization}
                        isDecorative
                        {...(sapoLogo(props.props.desk) === "" ? {} : { src: sapoLogo(props.props.desk) })}
                    />
                }
                foot={
                    <SapoTabs
                        say={t}
                        current="home"
                        onOpen={(id) => (id === "home" ? undefined : props.on.openKind(id))}
                    />
                }
                body={
                    <>
                        <div className={SAPO_UI.section}>
                            <span className={SAPO_UI.muted}>{t("greeting")}</span>
                            <Figures day={day} t={t} />
                        </div>
                        <div className={SAPO_UI.section}>
                            <b>{t("quick")}</b>
                            <div className={SAPO_UI.quick}>
                                <SapoButton label={t("newOrder")} onPress={() => props.on.ask("sapo.web-order", {})} />
                                <SapoButton label={t("counter")} look="outline" onPress={() => props.on.go("pos")} />
                            </div>
                        </div>
                        <Waiting day={day} onOpen={orders} t={t} />
                    </>
                }
            />
        </Fragment>
    )
}
