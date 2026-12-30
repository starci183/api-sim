import { Avatar, Fragment } from "@starci/grammar/common"
import { useState, type ReactElement, type ReactNode } from "react"
import type { DeskWords } from "@/modules/types"
import { HARAVAN_UI } from "./classNames"
import { HaravanGlyph } from "./picture"
import { HaravanSide } from "./side"

const BAR_ICONS = ["help", "chat", "apps"] as const

/** One page of the admin: the bar, the side menu and the content. */
interface HaravanScreenProps {
    readonly say: DeskWords
    readonly shop: string
    /** Where the shop's logo is served; empty for none. */
    readonly logo: string
    readonly current: string
    /** Where the reader is, after the logo; empty on a list. */
    readonly crumb?: string
    /** How many orders wait to be verified: the bell and the menu count them. */
    readonly waiting: number
    readonly onOpen: (kindId: string) => void
    readonly body: ReactNode
}

/** A page of the admin, with its bar and side menu. */
export const HaravanScreen = (props: HaravanScreenProps): ReactElement => {
    const t = props.say
    // counted, so pressing again shows the line again: it leaves by itself, in the sheet
    const [presses, setPresses] = useState(0)
    // in a narrow frame the side menu waits behind a button
    const [isMenu, setIsMenu] = useState(false)
    const soon = (): void => setPresses((count) => count + 1)
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={HARAVAN_UI.screen}>
                <header className={HARAVAN_UI.top}>
                    <button
                        type="button"
                        className={HARAVAN_UI.menu}
                        aria-label={t("menu")}
                        aria-expanded={isMenu}
                        onClick={() => setIsMenu(true)}
                    >
                        <HaravanGlyph name="menu" size={22} />
                    </button>
                    <span className={HARAVAN_UI.word}>{t("brand")}</span>
                    <span className={HARAVAN_UI.grow}>
                        <span className={HARAVAN_UI.crumb}>{props.crumb}</span>
                    </span>
                    {BAR_ICONS.map((id) => (
                        <button key={id} type="button" className={HARAVAN_UI.tool} aria-label={t(id)} onClick={soon}>
                            <HaravanGlyph name={id} />
                        </button>
                    ))}
                    <button
                        type="button"
                        className={HARAVAN_UI.tool}
                        aria-label={t("bell")}
                        onClick={() => props.onOpen("orders")}
                    >
                        <HaravanGlyph name="bell" />
                        {props.waiting === 0 ? null : <b>{props.waiting}</b>}
                    </button>
                    <span className={HARAVAN_UI.shop}>{props.shop}</span>
                    <Avatar name={props.shop} isDecorative {...(props.logo === "" ? {} : { src: props.logo })} />
                </header>
                <div className={HARAVAN_UI.body}>
                    <HaravanSide
                        say={t}
                        current={props.current}
                        isOpen={isMenu}
                        waiting={props.waiting}
                        onClose={() => setIsMenu(false)}
                        onOpen={props.onOpen}
                        onSoon={soon}
                    />
                    <div className={HARAVAN_UI.main}>{props.body}</div>
                </div>
                {presses === 0 ? null : (
                    <p key={presses} className={HARAVAN_UI.toast}>
                        {t("soon")}
                    </p>
                )}
            </div>
        </Fragment>
    )
}

interface HaravanButtonProps {
    readonly label: string
    readonly look?: "grey" | "primary" | "danger"
    /** A part that is not played: it answers with a line and no more. */
    readonly isDimmed?: boolean
    readonly glyph?: ReactNode
    readonly isDisabled?: boolean
    readonly onPress: () => void
}

/** A button as the admin draws it. */
export const HaravanButton = (props: HaravanButtonProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <button
            type="button"
            className={HARAVAN_UI.button}
            data-look={props.look ?? "grey"}
            data-off={props.isDimmed === true ? "true" : undefined}
            disabled={props.isDisabled}
            onClick={props.onPress}
        >
            {props.glyph}
            {props.label}
        </button>
    </Fragment>
)

type HaravanBadgeProps = { readonly tone: string; readonly label: string }

/** The status of a record as the admin marks it. */
export const HaravanBadge = (props: HaravanBadgeProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <span className={HARAVAN_UI.badge} data-tone={props.tone}>
            {props.label}
        </span>
    </Fragment>
)

export { HARAVAN_UI }
export { haravanSay, haravanMoney, haravanLogo, haravanWaiting, haravanWhen } from "./words"
export { HaravanGlyph } from "./picture"
