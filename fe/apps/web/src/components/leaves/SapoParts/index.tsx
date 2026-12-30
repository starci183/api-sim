import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import { SAPO_UI } from "@/modules/config"

interface SapoPartsButtonProps {
    readonly label: string
    readonly look?: "solid" | "outline" | "danger"
    readonly isDisabled?: boolean
    readonly onPress: () => void
}

/** A button as the app draws it. */
export const SapoPartsButton = (props: SapoPartsButtonProps): ReactElement => (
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
type SapoPartsBadgeProps = { readonly tone: string; readonly label: string }

/** The status of a record as the app marks it. */
export const SapoPartsBadge = (props: SapoPartsBadgeProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <span className={SAPO_UI.badge} data-tone={props.tone}>
            {props.label}
        </span>
    </Fragment>
)

interface SapoPartsIconButtonProps {
    /** What the button is called; only the icon is drawn. */
    readonly label: string
    readonly icon: ReactNode
    readonly isDimmed?: boolean
    readonly onPress: () => void
}

/** A bare icon of the app's bars; a dimmed one stands for a part that is not played. */
export const SapoPartsIconButton = (props: SapoPartsIconButtonProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <button
            type="button"
            className={SAPO_UI.iconButton}
            aria-label={props.label}
            data-dim={props.isDimmed === true ? "true" : undefined}
            onClick={props.onPress}
        >
            {props.icon}
        </button>
    </Fragment>
)

type SapoPartsToastProps = { readonly presses: number; readonly label: string }

/** The line a part that is not played answers with; counted, so it shows again, and it leaves by itself. */
export const SapoPartsToast = (props: SapoPartsToastProps): ReactElement | null =>
    props.presses === 0 ? null : (
        <Fragment reason="external: the simulated vendor's app">
            <p key={props.presses} className={SAPO_UI.toast} data-leaves="true">
                {props.label}
            </p>
        </Fragment>
    )

interface SapoPartsRowProps {
    readonly icon?: ReactNode
    readonly label: string
    readonly value?: ReactNode
    readonly isDimmed?: boolean
    /** An act that takes something away: red in its words. */
    readonly isDanger?: boolean
    readonly onPress: () => void
}

/** One pressable line: an icon, what it leads to, and a figure or the way in. */
export const SapoPartsRow = (props: SapoPartsRowProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <button
            type="button"
            className={SAPO_UI.item}
            data-dim={props.isDimmed === true ? "true" : undefined}
            data-danger={props.isDanger === true ? "true" : undefined}
            onClick={props.onPress}
        >
            {props.icon}
            <span className={SAPO_UI.grow}>{props.label}</span>
            {props.value}
        </button>
    </Fragment>
)
