import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import { SAPO_UI } from "./classNames"

/** One screen of the app: a bar, what scrolls, a foot. */
interface SapoScreenProps {
    readonly title: string
    readonly left?: ReactNode
    readonly right?: ReactNode
    readonly body: ReactNode
    readonly foot?: ReactNode
    /** The counter's bar is blue. */
    readonly isBlue?: boolean
}

/** A screen of the app, with its bar. */
export const SapoScreen = (props: SapoScreenProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <div className={SAPO_UI.screen}>
            <header className={SAPO_UI.nav} data-look={props.isBlue === true ? "blue" : undefined}>
                {props.left ?? <span className={SAPO_UI.side} />}
                <span className={SAPO_UI.navTitle}>{props.title}</span>
                {props.right ?? <span className={SAPO_UI.side} />}
            </header>
            <div className={SAPO_UI.scroll}>{props.body}</div>
            {props.foot}
        </div>
    </Fragment>
)

interface SapoButtonProps {
    readonly label: string
    readonly look?: "solid" | "outline" | "danger"
    readonly isDisabled?: boolean
    readonly onPress: () => void
}

/** A button as the app draws it. */
export const SapoButton = (props: SapoButtonProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <button
            type="button"
            className={SAPO_UI.button}
            data-look={props.look ?? "solid"}
            disabled={props.isDisabled}
            onClick={props.onPress}
        >
            {props.label}
        </button>
    </Fragment>
)

/** What a badge says and in which colour. */
type SapoBadgeProps = { readonly tone: string; readonly label: string }

/** The status of a record as the app marks it. */
export const SapoBadge = (props: SapoBadgeProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <span className={SAPO_UI.badge} data-tone={props.tone}>
            {props.label}
        </span>
    </Fragment>
)

export { SapoTabs } from "./tabs"
export { SapoIconButton, SapoRow, SapoToast } from "./parts"
export { SapoMoneyTake } from "./money"
export { SapoGlyph, SapoMark } from "./picture"

export { SAPO_UI }
export { sapoSay, sapoMoney, sapoLogo, sapoShopTime, sapoShortDay, sapoDate, sapoMoment } from "./words"
export { badgesOf } from "./badges"
