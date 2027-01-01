import { EntryFrame } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"

/** What a page without the tool around it hands its frame. */
type EntryShellProps = {
    /** The accessible name of the page's main region. */
    readonly label: string
    /** What stands under the task: the languages of an entry page, the tool's name under a permission request. */
    readonly footer: ReactNode
    readonly children: ReactNode
}

/** One task before the reader is inside, in the middle of the ground, with nothing in the corners. */
export const EntryShell = (props: EntryShellProps): ReactElement => (
    <EntryFrame label={props.label} layout="centred" footer={props.footer}>
        {props.children}
    </EntryFrame>
)
