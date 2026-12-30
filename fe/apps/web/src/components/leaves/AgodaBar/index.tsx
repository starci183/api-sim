import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { AGODA_ICONS } from "@/modules/config"
import { AGODA_BAR } from "./classNames"
import "./agoda-app.fragment.css"

/** What the bar over a screen says. */
interface AgodaBarProps {
    /** `home`: the property and its menu. `back`: a title after an arrow. `plain`: a white bar. `inbox`: the white bar of the messages, with their settings. */
    readonly kind: "home" | "back" | "plain" | "inbox"
    readonly title: string
    /** A second line under the title. */
    readonly sub?: string
    /** The address of the property's photo, or null. */
    readonly photo?: string | null
    /** The property's initials, drawn when it has no logo. */
    readonly initials?: string
    /** What a screen reader says for the control at the left. */
    readonly label: string
    /** What the greyed controls say on hover. */
    readonly notHere: string
    readonly onPress: () => void
}

type MarkProps = { readonly name: keyof typeof AGODA_ICONS }

/** One icon of the bar. */
const Mark = (props: MarkProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <svg className={AGODA_BAR.icon} viewBox="0 0 24 24" aria-hidden="true">
            <path d={AGODA_ICONS[props.name]} />
        </svg>
    </Fragment>
)

type OffProps = { readonly name: "search" | "support" | "gear"; readonly label: string }

/** A control of the app that api-sim has nothing for: it says so only when pressed. */
const Off = (props: OffProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <details className="agoda-app__no" name="agoda-no">
            <summary className={AGODA_BAR.off} aria-label={props.label}>
                <Mark name={props.name} />
            </summary>
            <output className="agoda-app__note">{props.label}</output>
        </details>
    </Fragment>
)

type PropertyProps = { readonly photo: string | null; readonly initials: string }

/** The property's round mark: the logo of its account, else its initials. */
const Property = (props: PropertyProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <svg className={AGODA_BAR.photo} viewBox="0 0 30 30" aria-hidden="true">
            <rect width="30" height="30" />
            {props.photo === null ? (
                <text x="15" y="19" textAnchor="middle">
                    {props.initials}
                </text>
            ) : (
                <image href={props.photo} width="30" height="30" preserveAspectRatio="xMidYMid slice" />
            )}
        </svg>
    </Fragment>
)

type ControlsProps = Pick<AgodaBarProps, "kind" | "notHere">

/** What stands at the right of the bar: nothing on a white one, save the settings of the messages. */
const Controls = (props: ControlsProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        {props.kind === "inbox" ? <Off name="gear" label={props.notHere} /> : null}
        {props.kind === "plain" ? <span className={AGODA_BAR.spacer} /> : null}
        {props.kind === "home" || props.kind === "back" ? (
            <Fragment reason="external: the simulated vendor's app">
                <Off name="search" label={props.notHere} />
                <Off name="support" label={props.notHere} />
            </Fragment>
        ) : null}
    </Fragment>
)

/** The bar at the top of a screen of Agoda's hotel app. */
export const AgodaBar = (props: AgodaBarProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <header
            className={AGODA_BAR.bar}
            data-kind={props.kind === "inbox" ? "plain" : props.kind}
            data-status-bar={props.kind === "home" || props.kind === "back" ? "light" : undefined}
        >
            <button type="button" className={AGODA_BAR.lead} onClick={props.onPress} aria-label={props.label}>
                {props.kind === "home" ? (
                    <Property photo={props.photo ?? null} initials={props.initials ?? ""} />
                ) : (
                    <Mark name="back" />
                )}
            </button>
            <span className={AGODA_BAR.title}>
                <span>
                    {props.title}
                    {props.kind === "home" ? <Mark name="down" /> : null}
                </span>
                {props.sub === undefined ? null : <small>{props.sub}</small>}
            </span>
            <Controls kind={props.kind} notHere={props.notHere} />
        </header>
    </Fragment>
)
