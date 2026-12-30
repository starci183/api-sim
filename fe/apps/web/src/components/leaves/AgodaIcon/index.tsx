import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { AGODA_ICONS } from "@/modules/config"

/** Which icon. */
type AgodaIconProps = { readonly name: keyof typeof AGODA_ICONS }

/** One icon of the app, in the colour of the words around it. */
export const AgodaIcon = (props: AgodaIconProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <svg className="agoda-app__icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d={AGODA_ICONS[props.name]} />
        </svg>
    </Fragment>
)
