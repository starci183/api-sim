import { sapoMoney, SapoIconButton, SAPO_UI, SapoGlyph, SapoMark, SapoRow } from "@/components/branches/SapoScreen"
import { Avatar, Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import type { DeskWords } from "@/modules/types"
import { SapoChart } from "./chart"
import type { SapoFigures } from "./day"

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
                        <SapoIconButton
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
                <SapoIconButton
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
                    <SapoRow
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
