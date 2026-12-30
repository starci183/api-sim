import { Avatar, Fragment } from "@starci/grammar/common"
import { useState, type ReactElement, type ReactNode } from "react"
import type { DeskWords, DeskData } from "@/modules/types"
import { HARAVAN_UI, shopPictureUrl } from "@/modules/config"
import { HaravanGlyph } from "@/components/leaves/HaravanGlyph"
import { HaravanSide } from "./component"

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

/** The words of Haravan's app as the reader made them; empty before the records stand. */
export const haravanSay = (desk: DeskData): DeskWords => (desk.state?.vendor === "haravan" ? desk.state.say : () => "")

/** Where the shop's logo at Haravan is served; empty when the account has none. */
export const haravanLogo = (desk: DeskData): string =>
    desk.state?.vendor === "haravan" && desk.state.data.logo !== null ? shopPictureUrl(desk.state.data.logo) : ""

/** How many orders wait to be verified. */
export const haravanWaiting = (desk: DeskData): number =>
    desk.state?.vendor === "haravan"
        ? desk.state.data.orders.filter((order) => order.confirmed_at === null && order.cancelled_at === null).length
        : 0
