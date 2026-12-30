import { Drawer, Stack } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { DemoStories } from "@/components/blocks/DemoStories"
import { PreviewCast } from "@/components/blocks/PreviewCast"
import { PreviewTraffic } from "@/components/blocks/PreviewTraffic"
import { VendorControls } from "@/components/blocks/VendorControls"
import { VendorScenario } from "@/components/blocks/VendorScenario"
import { WebhookNotice } from "@/components/blocks/WebhookNotice"
import type { PreviewFilling, VendorCalls } from "@/modules/types"

/** One of the two parts beside the phone, where it has no room there. */
export interface PreviewSideDrawerView {
    readonly side: "cast" | "traffic"
    readonly filling: PreviewFilling
    /** What the calls of the app are named, at every vendor a story may reach. */
    readonly calls: VendorCalls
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

type SideProps = { readonly filling: PreviewFilling; readonly calls: VendorCalls }

const TrafficSide = ({ filling, calls }: SideProps): ReactElement => (
    <Stack gap="section">
        <DemoStories vendor={filling.vendor} part="run" />
        <WebhookNotice vendor={filling.vendor} />
        <PreviewTraffic vendor={filling.vendor} calls={calls} />
        <DemoStories vendor={filling.vendor} part="list" />
        <VendorScenario vendor={filling.vendor} isCompact />
        <VendorControls vendor={filling.vendor} />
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
        {props.side === "cast" ? (
            <PreviewCast
                vendor={props.filling.vendor}
                quick={props.filling.quick}
                hasOwner={props.filling.screens?.current === "facebook"}
                isPersonless={props.filling.isPersonless === true}
            />
        ) : (
            <TrafficSide filling={props.filling} calls={props.calls} />
        )}
    </Drawer>
)
