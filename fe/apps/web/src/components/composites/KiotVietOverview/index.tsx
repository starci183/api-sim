import { KiotVietGlyph } from "@/components/leaves/KiotVietGlyph"
import { KiotVietNav } from "@/components/branches/KiotVietNav"
import { KiotVietNotice } from "@/components/leaves/KiotVietNotice"
import { filled, kiotvietOf } from "@/modules/config"
import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import { VendorLogo } from "@/components/leaves/VendorLogo"
import type { DeskSkinProps } from "@/modules/types"
import { KiotVietChart } from "@/components/leaves/KiotVietChart"
import { KV } from "./classNames"

/** The places of the overview that the simulation does not play. */
const SHORTCUTS = [
    { id: "loan", icon: "loan" },
    { id: "delivery", icon: "truck" },
    { id: "payment", icon: "receipt" },
    { id: "staff", icon: "staff" },
] as const

/** What KiotVietOverview is given. */
type KiotVietOverviewProps = DeskSkinProps

/** The first screen: today's sales and the last days'. */
export const KiotVietOverview = (props: KiotVietOverviewProps): ReactElement => {
    const [taps, setTaps] = useState(0)
    const state = kiotvietOf(props.props.desk)
    if (state === null) return <div className={KV.app} />
    const { data, words } = state
    return (
        <Fragment reason="external: the simulated KiotViet app">
            <div className={KV.app}>
                <div className={KV.head}>
                    <span className={KV.brand}>
                        <VendorLogo vendor="kiotviet" size={24} />
                        {filled(words, "brand")}
                    </span>
                    <KiotVietGlyph name="bell" label={filled(words, "notHere")} onPress={() => setTaps(taps + 1)} />
                    <KiotVietGlyph name="mail" label={filled(words, "notHere")} onPress={() => setTaps(taps + 1)} />
                </div>
                <div className={KV.body}>
                    <div className={KV.card}>
                        <span className={KV.meta}>{`${filled(words, "today")}, ${data.overview.today}`}</span>
                        <span className={KV.meta}>{`${data.overview.count} ${filled(words, "bills")}`}</span>
                        <span className={KV.big}>{data.overview.totalText}</span>
                        <span className={KV.meta}>{filled(words, "returns")}</span>
                    </div>
                    <div className={KV.cardShortcuts}>
                        {SHORTCUTS.map((each) => (
                            <button key={each.id} type="button" data-off="true" onClick={() => setTaps(taps + 1)}>
                                <KiotVietGlyph name={each.icon} />
                                {filled(words, each.id)}
                            </button>
                        ))}
                    </div>
                    <div className={KV.card}>
                        <span className={KV.cardTitle}>{filled(words, "revenue")}</span>
                        <KiotVietChart bars={data.overview.bars} />
                    </div>
                </div>
                <KiotVietNav on="overview" words={words} actions={props.on} />
                <KiotVietNotice key={taps} message={taps > 0 ? filled(words, "notHere") : ""} tone="note" />
            </div>
        </Fragment>
    )
}
