import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { MisaGlyph } from "@/components/leaves/MisaGlyph"

/** What closes a panel or a drawer. */
interface MisaCloseProps {
    readonly label: string
    readonly close: () => void
}

/** The cross at the top right. */
export const MisaClose = (props: MisaCloseProps): ReactElement => (
    <Fragment reason="external: MISA AMIS">
        <button type="button" className="misa-x" aria-label={props.label} onClick={props.close}>
            <MisaGlyph name="close" />
        </button>
    </Fragment>
)
