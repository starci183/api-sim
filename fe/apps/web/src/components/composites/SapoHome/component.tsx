import type { SapoPoint, DeskWords, SapoFigures } from "@/modules/types"
import { SAPO_UI, sapoMoney } from "@/modules/config"
import { Fragment, Avatar } from "@starci/grammar/common"
import { type ReactElement, useState } from "react"
import { SapoPartsIconButton, SapoPartsRow } from "@/components/leaves/SapoParts"
import { SapoGlyph, SapoMark } from "@/components/leaves/SapoGlyph"

/** The revenue of each hour or day up to now. */
type SapoChartProps = { readonly points: ReadonlyArray<SapoPoint> }

const WIDTH = 342
const HEIGHT = 96

/** The first, middle and last name under the line; a week shows every day. */
const labelsOf = (points: ReadonlyArray<SapoPoint>): ReadonlyArray<string> => {
    if (points.length <= 7) return points.map((point) => point.label)
    return [0, Math.floor(points.length / 2), points.length - 1].map((index) => points[index]?.label ?? "")
}

/** The line over its axis, running from the start of the span to now. */
export const SapoChart = (props: SapoChartProps): ReactElement => {
    const { points } = props
    const top = Math.max(1, ...points.map((point) => point.value))
    const x = (index: number): number =>
        points.length === 1 ? WIDTH / 2 : 4 + (index / (points.length - 1)) * (WIDTH - 8)
    const y = (value: number): number => HEIGHT - 8 - (value / top) * (HEIGHT - 20)
    const last = points.at(-1)
    return (
        <Fragment reason="external: the simulated vendor's app">
            <svg className={SAPO_UI.chart} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true">
                <path d={`M0 ${HEIGHT - 8}H${WIDTH}`} data-axis="true" />
                <polyline points={points.map((point, index) => `${x(index)},${y(point.value)}`).join(" ")} />
                {last === undefined ? null : <circle cx={x(points.length - 1)} cy={y(last.value)} r="3.5" />}
            </svg>
            <span className={SAPO_UI.labels}>
                {labelsOf(points).map((label) => (
                    <span key={label}>{label}</span>
                ))}
            </span>
        </Fragment>
    )
}

type SapoHomeFiguresProps = {
    readonly figures: SapoFigures
    readonly t: DeskWords
    readonly onDetail: () => void
}

/** The blue card, the three small figures and the line. */
export const SapoHomeFigures = (props: SapoHomeFiguresProps): ReactElement => {
    const { figures, t, onDetail } = props
    const [isHidden, setIsHidden] = useState(false)
    const cards = [
        ["orders", String(figures.orders)],
        ["average", sapoMoney(t, figures.average)],
        ["items", String(figures.items)],
    ] as const
    const eye = isHidden ? "eyeOff" : "eye"
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={SAPO_UI.blue}>
                <span className={SAPO_UI.grow}>
                    <span className={SAPO_UI.row1}>
                        {t("revenue")}
                        <SapoPartsIconButton
                            label={t(isHidden ? "showSum" : "hideSum")}
                            icon={<SapoGlyph name={eye} size={18} />}
                            onPress={() => setIsHidden(!isHidden)}
                        />
                    </span>
                    <span>{figures.when}</span>
                    <button type="button" className={SAPO_UI.pill} onClick={onDetail}>
                        {t("seeMore")}
                    </button>
                </span>
                <b className={SAPO_UI.big}>{isHidden ? "******" : sapoMoney(t, figures.revenue)}</b>
            </div>
            <div className={SAPO_UI.cards}>
                {cards.map(([word, value]) => (
                    <span key={word} className={SAPO_UI.card}>
                        <span className={SAPO_UI.muted}>{t(word)}</span>
                        <b>{value}</b>
                    </span>
                ))}
            </div>
            <SapoChart points={figures.points} />
        </Fragment>
    )
}

type SapoHomeQuickProps = { readonly t: DeskWords; readonly onSell: () => void; readonly onSoon: () => void }

/** The four quick actions; two are not played. */
export const SapoHomeQuick = (props: SapoHomeQuickProps): ReactElement => {
    const { t, onSell, onSoon } = props
    const tiles = [
        { word: "newOrder", tone: "blue", glyph: "bag", onPress: onSell, isDimmed: false },
        { word: "counter", tone: "blue", glyph: "counter", onPress: onSell, isDimmed: false },
        { word: "stockTake", tone: "purple", glyph: "count", onPress: onSoon, isDimmed: true },
        { word: "chat", tone: "green", glyph: "chat", onPress: onSoon, isDimmed: true },
    ] as const
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={SAPO_UI.quick}>
                {tiles.map(({ word, tone, glyph, onPress, isDimmed }) => (
                    <button
                        key={word}
                        type="button"
                        className={SAPO_UI.tile}
                        data-dim={isDimmed ? "true" : undefined}
                        onClick={onPress}
                    >
                        <SapoGlyph name={glyph} tone={tone} tile={38} />
                        {t(word)}
                    </button>
                ))}
            </div>
        </Fragment>
    )
}

type SapoHomeHeaderProps = {
    readonly t: DeskWords
    readonly organization: string
    /** Empty when the account has none. */
    readonly logo: string
    /** How many orders wait; the bell counts them. */
    readonly waiting: number
    readonly onBell: () => void
}

/** Who reads, which shop, and the bell. */
export const SapoHomeHeader = (props: SapoHomeHeaderProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <div className={SAPO_UI.head}>
            {props.logo === "" ? <SapoMark /> : <Avatar name={props.organization} isDecorative src={props.logo} />}
            <span className={SAPO_UI.grow}>
                <span className={SAPO_UI.muted}>{`${props.t("hello")} ${props.t("greeting")}`}</span>
                <b>{props.organization}</b>
            </span>
            <span className={SAPO_UI.bell}>
                <SapoPartsIconButton
                    label={props.t("bell")}
                    icon={<SapoGlyph name="bell" size={20} />}
                    onPress={props.onBell}
                />
                {props.waiting === 0 ? null : <b>{props.waiting}</b>}
            </span>
        </div>
    </Fragment>
)

type SapoHomeWaitingProps = { readonly t: DeskWords; readonly figures: SapoFigures; readonly onOpen: () => void }

/** The orders that wait for somebody, each with its count. */
export const SapoHomeWaiting = (props: SapoHomeWaitingProps): ReactElement => {
    const rows = [
        ["toPay", props.figures.unpaid],
        ["toProcess", props.figures.unapproved],
        ["toShip", props.figures.waiting],
    ] as const
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={SAPO_UI.section}>
                <b>{props.t("waiting")}</b>
                {rows.map(([word, count]) => (
                    <SapoPartsRow
                        key={word}
                        label={props.t(word)}
                        value={
                            <>
                                <b>{count}</b>
                                <SapoGlyph name="into" size={16} />
                            </>
                        }
                        onPress={props.onOpen}
                    />
                ))}
            </div>
        </Fragment>
    )
}
