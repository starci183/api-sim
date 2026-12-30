import type { ReactElement, ReactNode } from "react"
import { SIDE_NOTE_CLASS_NAME, SIDE_NOTE_MAIN_CLASS_NAME, SIDE_NOTE_SIDE_CLASS_NAME } from "./classNames"

/** The two parts. */
type SideNoteProps = {
    readonly main: ReactNode
    readonly side: ReactNode
}

/** A main column with a short note beside it. */
export const SideNote = (props: SideNoteProps): ReactElement => (
    <div className={SIDE_NOTE_CLASS_NAME}>
        <div className={SIDE_NOTE_MAIN_CLASS_NAME}>{props.main}</div>
        <div className={SIDE_NOTE_SIDE_CLASS_NAME}>{props.side}</div>
    </div>
)
