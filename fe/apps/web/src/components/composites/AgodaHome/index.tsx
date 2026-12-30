import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { AgodaBar } from "@/components/leaves/AgodaBar"
import { AgodaOff } from "@/components/leaves/AgodaOff"
import { AgodaTabs } from "@/components/leaves/AgodaTabs"
import type { AgodaView, DeskSkinProps } from "@/modules/types"
import { AGODA_HOME } from "./classNames"

/** What the screen is given. */
type AgodaHomeProps = DeskSkinProps

type SalesProps = { readonly view: AgodaView; readonly open: (kindId: string) => void }

/** What was sold, and what happens today. */
const Sales = (props: SalesProps): ReactElement => {
    const { home, bar } = props.view
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={AGODA_HOME.cards}>
                <div className={AGODA_HOME.top}>
                    <h4>{home.sales}</h4>
                    <AgodaOff kind="pill" notHere={bar.notHere} icon="clock">
                        {home.period}
                    </AgodaOff>
                </div>
                <div>
                    {home.figures.map((figure) => (
                        <Fragment key={figure.id} reason="external: the simulated vendor's app">
                            <span className={AGODA_HOME.figure}>
                                <span className={AGODA_HOME.grey}>{figure.label}</span>
                                <b>{figure.value}</b>
                            </span>
                        </Fragment>
                    ))}
                </div>
                <button type="button" className={AGODA_HOME.card} onClick={() => props.open("bookings")}>
                    <h4>{home.reservations}</h4>
                    {home.counts.map((count) => (
                        <Fragment key={count.id} reason="external: the simulated vendor's app">
                            <span className={AGODA_HOME.pair}>
                                <span>{count.label}</span>
                                <span>{count.value}</span>
                            </span>
                        </Fragment>
                    ))}
                </button>
                <button type="button" className={AGODA_HOME.card} onClick={() => props.open("messages")}>
                    <h4>{home.messages}</h4>
                    <span className={AGODA_HOME.grey}>{home.unread}</span>
                </button>
            </div>
        </Fragment>
    )
}

/** The first screen of Agoda's hotel app. */
export const AgodaHome = (props: AgodaHomeProps): ReactElement => {
    const view = props.props.desk.state?.vendor === "agoda" ? props.props.desk.state.data : undefined
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={AGODA_HOME.app}>
                {view === undefined ? null : (
                    <Fragment reason="external: the simulated vendor's app">
                        <AgodaBar
                            kind="home"
                            title={view.bar.name}
                            photo={view.bar.photo}
                            initials={view.bar.initials}
                            label={view.bar.menu}
                            notHere={view.bar.notHere}
                            onPress={() => props.on.go("menu")}
                        />
                        <div className={AGODA_HOME.body}>
                            <div className={AGODA_HOME.navy}>{view.home.hello}</div>
                            <Sales view={view} open={props.on.openKind} />
                        </div>
                        <AgodaTabs on="home" bar={view.bar} go={props.on.go} openKind={props.on.openKind} />
                    </Fragment>
                )}
            </div>
        </Fragment>
    )
}
