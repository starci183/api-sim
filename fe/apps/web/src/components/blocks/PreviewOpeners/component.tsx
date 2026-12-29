import { Button, Cluster } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** The names of the two parts that have no room. */
export interface PreviewOpenersView {
    readonly cast: string
    readonly traffic: string
}

/** What the two buttons open. */
export interface PreviewOpenersActions {
    readonly openCast: () => void
    readonly openTraffic: () => void
}

/** Props for {@link PreviewOpenersBase}. */
export type PreviewOpenersBaseProps = { readonly props: PreviewOpenersView; readonly on: PreviewOpenersActions }

/** The two buttons over the phone where what stands beside it has no room. */
export const PreviewOpenersBase = (props: PreviewOpenersBaseProps): ReactElement => (
    <Cluster gap="identity">
        <Button variant="border" onPress={props.on.openCast}>
            {props.props.cast}
        </Button>
        <Button variant="border" onPress={props.on.openTraffic}>
            {props.props.traffic}
        </Button>
    </Cluster>
)
