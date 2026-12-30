import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { HARAVAN_UI } from "@/modules/config"

type HaravanBadgeProps = { readonly tone: string; readonly label: string }

/** The status of a record as the admin marks it. */
export const HaravanBadge = (props: HaravanBadgeProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <span className={HARAVAN_UI.badge} data-tone={props.tone}>
            {props.label}
        </span>
    </Fragment>
)
