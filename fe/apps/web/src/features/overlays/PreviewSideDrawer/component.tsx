import { Drawer, Stack } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { DeskAside } from "@/components/blocks/DeskAside"
import { PreviewCast } from "@/components/blocks/PreviewCast"
import { PreviewTraffic } from "@/components/blocks/PreviewTraffic"
import { VendorActForm } from "@/components/blocks/VendorActForm"
import { VendorControls } from "@/components/blocks/VendorControls"
import { VendorScenario } from "@/components/blocks/VendorScenario"
import { WebhookNotice } from "@/components/blocks/WebhookNotice"
import type { PreviewFilling } from "@/modules/types"

/** One of the two parts beside the phone, where it has no room there. */
export interface PreviewSideDrawerView {
    readonly side: "cast" | "traffic"
    readonly filling: PreviewFilling
    readonly isOpen: boolean
    readonly title: string
    readonly closeLabel: string
}

/** What the drawer reports. */
export interface PreviewSideDrawerActions {
    readonly close: () => void
}

/** Props for {@link PreviewSideDrawerBase}. */
export type PreviewSideDrawerBaseProps = {
    readonly props: PreviewSideDrawerView
    readonly on: PreviewSideDrawerActions
}

type SideProps = { readonly filling: PreviewFilling }

const TrafficSide = ({ filling }: SideProps): ReactElement => (
    <Stack gap="section">
        {filling.desk?.skin === "window" ? <DeskAside vendor={filling.vendor} start={filling.desk.start} /> : null}
        <WebhookNotice vendor={filling.vendor} />
        <PreviewTraffic vendor={filling.vendor} calls={filling.calls} />
        <VendorScenario vendor={filling.vendor} isCompact />
        <VendorControls vendor={filling.vendor} />
    </Stack>
)

const CastSide = ({ filling }: SideProps): ReactElement => (
    <Stack gap="section">
        <PreviewCast vendor={filling.vendor} quick={filling.quick} hasOther={filling.desk === undefined} />
        {filling.desk === undefined || filling.desk.skin !== undefined ? null : (
            <VendorActForm vendor={filling.vendor} only={filling.desk.jobs} />
        )}
        {filling.desk?.skin === undefined ? null : <DeskAside vendor={filling.vendor} start={filling.desk.start} />}
    </Stack>
)

/** The people and their phrases, or what the app received and sent, over the phone. */
export const PreviewSideDrawerBase = ({ props, on }: PreviewSideDrawerBaseProps): ReactElement => (
    <Drawer
        title={props.title}
        closeLabel={props.closeLabel}
        isOpen={props.isOpen}
        onOpenChange={(isOpen) => {
            if (!isOpen) on.close()
        }}
    >
        {props.side === "cast" ? <CastSide filling={props.filling} /> : <TrafficSide filling={props.filling} />}
    </Drawer>
)
