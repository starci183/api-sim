import { sapoLogo, sapoSay, SapoScreen, SapoTabs, SapoToast, SAPO_UI } from "@/components/branches/SapoScreen"
import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import type { DeskSkinProps } from "@/modules/types"
import { sapoFigures, type SapoSpan } from "./day"
import { SapoHomeFigures, SapoHomeHeader, SapoHomeQuick, SapoHomeWaiting } from "./sections"

const SPANS = ["today", "week", "month"] as const

type SapoHomeProps = DeskSkinProps

/** Sapo's overview: who and which shop, the figures of a span, the quick actions and what waits. */
export const SapoHome = (props: SapoHomeProps): ReactElement => {
    const t = sapoSay(props.props.desk)
    const state = props.props.desk.state?.vendor === "sapo" ? props.props.desk.state.data : null
    const [span, setSpan] = useState<SapoSpan>("today")
    const [presses, setPresses] = useState(0)
    // the clock is read once for the screen, so the figures do not move under the reader
    const [now, setNow] = useState(() => Date.now())
    const figures = sapoFigures(state, span, now)
    const orders = (): void => props.on.openKind("orders")
    const soon = (): void => setPresses((count) => count + 1)
    return (
        <Fragment reason="external: the simulated vendor's app">
            <SapoScreen
                title=""
                foot={
                    <>
                        <SapoToast presses={presses} label={t("soon")} />
                        <SapoTabs
                            say={t}
                            current="home"
                            onOpen={(id) => {
                                if (id === "products") props.on.openKind("products")
                                else if (id !== "home") props.on.go(id)
                            }}
                        />
                    </>
                }
                body={
                    <>
                        <SapoHomeHeader
                            t={t}
                            organization={props.props.desk.organization}
                            logo={sapoLogo(props.props.desk)}
                            waiting={figures.unapproved}
                            onBell={orders}
                        />
                        <div className={SAPO_UI.section}>
                            <span className={SAPO_UI.segments}>
                                {SPANS.map((each) => (
                                    <button
                                        key={each}
                                        type="button"
                                        aria-pressed={each === span}
                                        onClick={() => {
                                            setNow(Date.now())
                                            setSpan(each)
                                        }}
                                    >
                                        {t(each)}
                                    </button>
                                ))}
                            </span>
                            <SapoHomeFigures figures={figures} t={t} onDetail={orders} />
                        </div>
                        <div className={SAPO_UI.section}>
                            <b>{t("quick")}</b>
                            <SapoHomeQuick t={t} onSell={() => props.on.go("pos")} onSoon={soon} />
                        </div>
                        <SapoHomeWaiting t={t} figures={figures} onOpen={orders} />
                    </>
                }
            />
        </Fragment>
    )
}
