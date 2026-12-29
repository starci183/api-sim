import { Alert } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** What the gate says. */
export interface AccessGateView {
    /** The reader may not see this page and is being sent elsewhere. */
    readonly isLeaving: boolean
    readonly message: string
}

/** Props for {@link AccessGateBase}. */
export type AccessGateBaseProps = {
    readonly props: AccessGateView
}

const AccessGateView = ({ props }: AccessGateBaseProps): ReactElement | null =>
    props.isLeaving ? <Alert tone="informative" title={props.message} /> : null

/** Says why the page is about to change; nothing for a reader who is where they may be. */
export const AccessGateBase = (props: AccessGateBaseProps): ReactElement | null => <AccessGateView {...props} />
