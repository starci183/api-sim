import type { DeskWords } from "@/modules/types"
import { SAPO_UI } from "@/components/branches/SapoScreen"
import { ChartBarIcon, CubeIcon, EllipsisHorizontalIcon, HomeIcon, ShoppingBagIcon } from "@heroicons/react/24/outline"
import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"

/** Where the reader stands, and where the tabs lead; a part not simulated answers one line. */
type SapoTabsProps = {
    readonly current: "home" | "orders" | "products"
    readonly say: DeskWords
    readonly onOpen: (id: "home" | "orders" | "products") => void
}

const TABS = [
    { id: "home", Icon: HomeIcon, word: "home" },
    { id: "orders", Icon: ShoppingBagIcon, word: "ordersTab" },
    { id: "products", Icon: CubeIcon, word: "products" },
    { id: "report", Icon: ChartBarIcon, word: "report" },
    { id: "more", Icon: EllipsisHorizontalIcon, word: "more" },
] as const

/** The tab bar at the foot of the app. */
export const SapoTabs = (props: SapoTabsProps): ReactElement => {
    const t = props.say
    // counted, so pressing again shows the line again: it leaves by itself, in the sheet
    const [presses, setPresses] = useState(0)
    return (
        <Fragment reason="external: the simulated vendor's app">
            {presses === 0 ? null : (
                <p key={presses} className={SAPO_UI.toast}>
                    {t("soon")}
                </p>
            )}
            <nav className={SAPO_UI.tabs}>
                {TABS.map(({ id, Icon, word }) => (
                    <button
                        key={id}
                        type="button"
                        className={SAPO_UI.tab}
                        aria-current={props.current === id ? "page" : undefined}
                        onClick={() =>
                            id === "report" || id === "more" ? setPresses((count) => count + 1) : props.onOpen(id)
                        }
                    >
                        <Icon width={22} height={22} />
                        {t(word)}
                    </button>
                ))}
            </nav>
        </Fragment>
    )
}
