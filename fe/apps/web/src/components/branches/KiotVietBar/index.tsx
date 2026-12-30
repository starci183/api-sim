import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { KiotVietGlyphName } from "@/modules/config"
import { KiotVietGlyph } from "@/components/leaves/KiotVietGlyph"
import { KV } from "./classNames"

/** The button on the left of the bar: the words a screen reader says, its glyph and where it leads. */
interface KiotVietBarLeave {
    readonly label: string
    readonly icon: "back" | "close"
    readonly go: () => void
}

/** One thing on the right of the bar: a glyph, or a word that does something. */
interface KiotVietBarAction {
    readonly label: string
    readonly icon?: KiotVietGlyphName
    readonly onPress?: () => void
    readonly isDisabled?: boolean
    /** A place the simulation does not play: drawn grey. */
    readonly isOff?: boolean
}

/** What the bar over a screen holds. */
type KiotVietBarProps = {
    readonly title: string
    readonly sub?: string
    /** No button on the left when left out. */
    readonly leave?: KiotVietBarLeave
    readonly actions?: ReadonlyArray<KiotVietBarAction>
}

/** One thing on the right. */
const actionOf = (action: KiotVietBarAction): ReactElement => {
    const face = action.icon === undefined ? action.label : <KiotVietGlyph name={action.icon} />
    return (
        <Fragment reason="external: the simulated KiotViet app">
            {action.onPress === undefined ? (
                face
            ) : (
                <button
                    type="button"
                    className={action.icon === undefined ? KV.link : undefined}
                    aria-label={action.label}
                    disabled={action.isDisabled}
                    data-off={action.isOff}
                    onClick={action.onPress}
                >
                    {face}
                </button>
            )}
        </Fragment>
    )
}

/** The bar over a pushed screen or a form. */
export const KiotVietBar = (props: KiotVietBarProps): ReactElement => (
    <Fragment reason="external: the simulated KiotViet app">
        <div className={KV.bar}>
            <span className={KV.barSide}>
                {props.leave === undefined ? null : (
                    <button type="button" aria-label={props.leave.label} onClick={props.leave.go}>
                        <KiotVietGlyph name={props.leave.icon} />
                    </button>
                )}
            </span>
            <span className={KV.barTitle}>
                {props.title}
                {props.sub === undefined ? null : <span className={KV.barSub}>{props.sub}</span>}
            </span>
            <span className={KV.barSide}>
                {(props.actions ?? []).map((action) => (
                    <span key={`${action.label}-${action.icon ?? ""}`}>{actionOf(action)}</span>
                ))}
            </span>
        </div>
    </Fragment>
)
