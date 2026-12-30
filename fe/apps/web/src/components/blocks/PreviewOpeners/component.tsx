import { Button, Cluster, IconButton } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ICON_SOURCES } from "@/components/leaves/Icon"

/** The names of the two parts that have no room, and of the phone opened over the whole screen. */
export interface PreviewOpenersView {
    readonly cast: string
    readonly traffic: string
    readonly enlarge: string
    /** Only a phone is opened over the whole window. */
    readonly hasZoom: boolean
    /** False where the people stand over the middle. */
    readonly hasCast: boolean
}

/** What the buttons open. */
export interface PreviewOpenersActions {
    readonly openCast: () => void
    readonly openTraffic: () => void
    readonly enlarge: () => void
}

/** Props for {@link PreviewOpenersBase}. */
export type PreviewOpenersBaseProps = { readonly props: PreviewOpenersView; readonly on: PreviewOpenersActions }

/** The buttons over the phone where what stands beside it has no room. */
export const PreviewOpenersBase = (props: PreviewOpenersBaseProps): ReactElement => (
    <Cluster gap="identity">
        {props.props.hasCast ? (
            <Button variant="border" onPress={props.on.openCast}>
                {props.props.cast}
            </Button>
        ) : null}
        <Button variant="border" onPress={props.on.openTraffic}>
            {props.props.traffic}
        </Button>
        {props.props.hasZoom ? (
            <IconButton source={ICON_SOURCES.enlarge} label={props.props.enlarge} onPress={props.on.enlarge} />
        ) : null}
    </Cluster>
)
