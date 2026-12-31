import { EntryFrame } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import { SiteBrand } from "@/components/composites/SiteBrand"

/** What a page without the tool around it hands its frame. */
type EntryShellProps = {
    /** The accessible name of the page's main region. */
    readonly label: string
    readonly brand: string
    /** Where the brand leads; absent on a screen that must be answered. */
    readonly homeHref?: string
    readonly children: ReactNode
}

/** One task before the reader is inside: the brand in the corner and the card in the middle of the ground. */
export const EntryShell = (props: EntryShellProps): ReactElement => (
    <EntryFrame
        label={props.label}
        layout="centred"
        identity={
            <SiteBrand name={props.brand} {...(props.homeHref === undefined ? {} : { href: props.homeHref })} />
        }
        tools={null}
        footer={null}
    >
        {props.children}
    </EntryFrame>
)
