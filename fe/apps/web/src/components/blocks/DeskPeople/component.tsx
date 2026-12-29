import { Tabs } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** One person of the switch. */
export interface DeskPerson {
    readonly id: string
    readonly label: string
}

/** Who can be played, and who is. */
export interface DeskPeopleView {
    readonly label: string
    readonly people: ReadonlyArray<DeskPerson>
    readonly playedId: string
}

/** What it reports. */
export interface DeskPeopleActions {
    readonly play: (id: string) => void
}

/** Props for {@link DeskPeopleBase}. */
export type DeskPeopleBaseProps = { readonly props: DeskPeopleView; readonly on: DeskPeopleActions }

/** The played people as one row over a browser window. */
export const DeskPeopleBase = (props: DeskPeopleBaseProps): ReactElement => (
    <Tabs
        kind="filter"
        label={props.props.label}
        items={props.props.people}
        selectedKey={props.props.playedId}
        onSelect={props.on.play}
    />
)
