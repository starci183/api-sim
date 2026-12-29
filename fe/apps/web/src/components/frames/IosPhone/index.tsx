import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import type { PhoneScreen } from "@/modules/types"
import { IOS_PHONE } from "./classNames"

/** What the phone shows round an app. */
interface IosPhoneProps {
    readonly screen: PhoneScreen
    /** The ground under the app: it decides the colour of the home bar. */
    readonly tone: "light" | "dark"
    /** The colour of the status bar: white unless the app under it is light at its top. */
    readonly ink?: "dark" | undefined
    readonly children: ReactNode
}

/** How full the battery is, in percent. */
type SignalsProps = { readonly battery: number }

/** Signal, network and battery, drawn in points of the screen. */
const Signals = (props: SignalsProps): ReactElement => (
    <svg className={IOS_PHONE.signals} viewBox="0 0 71 15" aria-hidden="true">
        <g fill="currentColor">
            <rect x="0.5" y="5" width="3" height="4" rx="0.8" />
            <rect x="5" y="3.9" width="3" height="5.1" rx="0.8" />
            <rect x="9.5" y="2.4" width="3" height="6.6" rx="0.8" />
            <rect x="14" y="1.2" width="3" height="7.8" rx="0.8" opacity="0.3" />
            <rect x="0.5" y="10.6" width="3" height="3.2" rx="0.8" />
            <rect x="5" y="10.6" width="3" height="3.2" rx="0.8" />
            <rect x="9.5" y="10.6" width="3" height="3.2" rx="0.8" />
            <rect x="14" y="10.6" width="3" height="3.2" rx="0.8" opacity="0.3" />
        </g>
        <g fill="none" stroke="currentColor">
            <path d="M23.4 5.1a10.6 10.6 0 0 1 14.2 0" strokeWidth="2.2" opacity="0.3" />
            <path d="M25.7 7.9a7 7 0 0 1 9.6 0" strokeWidth="2.4" />
        </g>
        <path d="M30.5 13 28.1 10.5a3.5 3.5 0 0 1 4.8 0Z" fill="currentColor" />
        <rect x="43.5" y="0.8" width="24" height="13.4" rx="4" fill="currentColor" opacity="0.5" />
        <svg x="43.5" y="0.8" width={(24 * props.battery) / 100} height="13.4">
            <rect width="24" height="13.4" rx="4" fill="currentColor" />
        </svg>
        <text className={IOS_PHONE.battery} x="55" y="11.6" textAnchor="middle">
            {props.battery}
        </text>
        <path d="M69 5.4a2.4 2.4 0 0 1 0 4.2Z" fill="currentColor" opacity="0.5" />
    </svg>
)

/** The keys on the edges of the case, from the top. */
const KEYS = ["action", "louder", "quieter", "side"] as const

/** The case of an iPhone and what its system draws, round the app it is given. The screen is as large as the stage says. */
export const IosPhone = (props: IosPhoneProps): ReactElement => (
    <Fragment reason="external: iPhone">
        <div className={IOS_PHONE.body}>
            {KEYS.map((key) => (
                <span key={key} className={IOS_PHONE.key} data-key={key} aria-hidden="true" />
            ))}
            <span className={IOS_PHONE.rim} aria-hidden="true" />
            <section
                className={IOS_PHONE.root}
                data-tone={props.tone}
                data-ink={props.ink}
                aria-label={props.screen.label}
            >
                {props.children}
                <div className={IOS_PHONE.status} aria-hidden="true">
                    <span className={IOS_PHONE.clock}>{props.screen.clock}</span>
                    <Signals battery={props.screen.battery} />
                </div>
                <span className={IOS_PHONE.island} aria-hidden="true" />
                <span className={IOS_PHONE.home} aria-hidden="true" />
            </section>
        </div>
    </Fragment>
)
