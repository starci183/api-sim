import { Button, Cluster, IconButton } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ICON_SOURCES } from "@/components/leaves/Icon"

/** The names of the part that has no room, and of the window opened over the whole screen. */
export interface PreviewOpenersView {
    readonly traffic: string
    readonly enlarge: string
}

/** What the buttons open. */
export interface PreviewOpenersActions {
    readonly openTraffic: () => void
    readonly enlarge: () => void
}

/** Props for {@link PreviewOpenersBase}. */
export type PreviewOpenersBaseProps = { readonly props: PreviewOpenersView; readonly on: PreviewOpenersActions }

/** The buttons over a desk where what stands beside it has no room. */
export const PreviewOpenersBase = (props: PreviewOpenersBaseProps): ReactElement => (
    <Cluster gap="identity">
        <Button variant="border" onPress={props.on.openTraffic}>
            {props.props.traffic}
        </Button>
        <IconButton source={ICON_SOURCES.enlarge} label={props.props.enlarge} onPress={props.on.enlarge} />
    </Cluster>
)
