import {
    ArchiveBoxIcon,
    Bars3Icon,
    ChartBarIcon,
    Cog6ToothIcon,
    CubeIcon,
    HomeIcon,
    ShoppingBagIcon,
    TagIcon,
    TruckIcon,
    UserIcon,
    XMarkIcon,
} from "@heroicons/react/24/outline"
import { Avatar, Fragment } from "@starci/grammar/common"
import { useState, type ReactElement, type ReactNode } from "react"
import type { DeskWords } from "@/modules/types"
import { HARAVAN_UI } from "./classNames"

const RAIL = [
    { id: "home", Icon: HomeIcon },
    { id: "orders", Icon: ShoppingBagIcon },
    { id: "ship", Icon: TruckIcon },
    { id: "products", Icon: CubeIcon },
    { id: "customers", Icon: UserIcon },
    { id: "stock", Icon: ArchiveBoxIcon },
    { id: "promo", Icon: TagIcon },
    { id: "report", Icon: ChartBarIcon },
    { id: "config", Icon: Cog6ToothIcon },
] as const

const LIVE: ReadonlySet<string> = new Set(["orders", "products", "customers"])

/** One page of the admin: the bar, the folded side menu and the content. */
interface HaravanScreenProps {
    readonly say: DeskWords
    readonly shop: string
    /** Where the shop's logo is served; empty for none. */
    readonly logo: string
    readonly current: string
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
    const menu = (
        <Fragment reason="external: the simulated vendor's app">
            <button
                type="button"
                className={HARAVAN_UI.menu}
                aria-label={t("menu")}
                aria-expanded={isMenu}
                onClick={() => setIsMenu((was) => !was)}
            >
                {isMenu ? <XMarkIcon width={20} height={20} /> : <Bars3Icon width={22} height={22} />}
            </button>
        </Fragment>
    )
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={HARAVAN_UI.screen}>
                <header className={HARAVAN_UI.top}>
                    {menu}
                    <span className={HARAVAN_UI.word}>{t("brand")}</span>
                    <span className={HARAVAN_UI.grow} />
                    {props.logo === "" ? null : <Avatar name={props.shop} isDecorative src={props.logo} />}
                    <span>{props.shop}</span>
                </header>
                <div className={HARAVAN_UI.body}>
                    <nav className={HARAVAN_UI.rail} data-open={isMenu}>
                        {menu}
                        {RAIL.map(({ id, Icon }) => (
                            <button
                                key={id}
                                type="button"
                                className={HARAVAN_UI.railItem}
                                aria-label={t(`rail.${id}`)}
                                aria-current={props.current === id ? "page" : undefined}
                                data-off={!LIVE.has(id)}
                                onClick={() => {
                                    setIsMenu(false)
                                    if (LIVE.has(id)) props.onOpen(id)
                                    else setPresses((count) => count + 1)
                                }}
                            >
                                <Icon width={20} height={20} />
                                <span className={HARAVAN_UI.label}>{t(`rail.${id}`)}</span>
                            </button>
                        ))}
                    </nav>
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
            disabled={props.isDisabled}
            onClick={props.onPress}
        >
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
export { haravanSay, haravanMoney, haravanLogo } from "./words"
