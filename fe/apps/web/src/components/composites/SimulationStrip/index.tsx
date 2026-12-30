import { Alert } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** The sentence of the strip. */
type SimulationStripProps = { readonly warning: string }

/** The strip that says these are not the vendors' pages: it stands on every screen and cannot be closed. */
export const SimulationStrip = (props: SimulationStripProps): ReactElement => (
    <Alert kind="callout" tone="cautionary" title={props.warning} />
)
