import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** The code to draw: as many cells a side, the dark ones as a path, and the screen it stands on. */
type BankCodeProps = { readonly size: number; readonly path: string; readonly on: "camera" | "frame" }

/** A QR code as vectors. */
export const BankCode = (props: BankCodeProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <svg
            className="bank-phone__code"
            data-on={props.on}
            viewBox={`0 0 ${props.size} ${props.size}`}
            aria-hidden="true"
            focusable="false"
        >
            <path d={props.path} />
        </svg>
    </Fragment>
)
