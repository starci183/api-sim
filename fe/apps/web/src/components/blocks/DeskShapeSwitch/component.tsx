import { Tabs } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { DeskShapeBar } from "@/components/frames/DeskShapeBox"

/** One shape on offer. */
export interface DeskShapeItem {
    readonly id: string
    readonly label: string
}

/** The shapes, and the one on show. */
export interface DeskShapeSwitchView {
    readonly label: string
    readonly items: ReadonlyArray<DeskShapeItem>
    readonly selected: string
}

/** What it reports. */
export interface DeskShapeSwitchActions {
    readonly choose: (id: string) => void
}

/** Props for {@link DeskShapeSwitchBase}. */
export type DeskShapeSwitchBaseProps = { readonly props: DeskShapeSwitchView; readonly on: DeskShapeSwitchActions }

/** The switch between the window and the phone. */
export const DeskShapeSwitchBase = (props: DeskShapeSwitchBaseProps): ReactElement => (
    <DeskShapeBar>
        <Tabs
            kind="filter"
            label={props.props.label}
            items={props.props.items}
            selectedKey={props.props.selected}
            onSelect={props.on.choose}
        />
    </DeskShapeBar>
)
