import { Drawer, Stack } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { DemoStories } from "@/components/blocks/DemoStories"
import { DeskAside } from "@/components/blocks/DeskAside"
import { PreviewTraffic } from "@/components/blocks/PreviewTraffic"
import { VendorActForm } from "@/components/blocks/VendorActForm"
import { VendorControls } from "@/components/blocks/VendorControls"
import { VendorScenario } from "@/components/blocks/VendorScenario"
import { WebhookNotice } from "@/components/blocks/WebhookNotice"
import type { PreviewFilling, VendorCalls } from "@/modules/types"

/** What stands at the right of a window, where it has no room there. */
export interface PreviewSideDrawerView {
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
        {filling.desk?.asideJobs === undefined ? null : (
            <VendorActForm
                vendor={filling.vendor}
                only={filling.desk.asideJobs}
                asksWho={filling.desk.usesPlayed !== true}
            />
        )}
        <DeskAside vendor={filling.vendor} start={filling.desk?.start} />
        <DemoStories vendor={filling.vendor} part="run" />
        <WebhookNotice vendor={filling.vendor} />
        <PreviewTraffic vendor={filling.vendor} calls={calls} />
        <DemoStories vendor={filling.vendor} part="list" />
        <VendorScenario vendor={filling.vendor} part="warning" />
        <VendorControls vendor={filling.vendor} />
    </Stack>
)

/** The jobs of a window, and what the app received and sent, over it. */
export const PreviewSideDrawerBase = ({ props, on }: PreviewSideDrawerBaseProps): ReactElement => (
    <Drawer
        title={props.title}
        closeLabel={props.closeLabel}
        isOpen={props.isOpen}
        onOpenChange={(isOpen) => {
            if (!isOpen) on.close()
        }}
    >
        <TrafficSide filling={props.filling} calls={props.calls} />
    </Drawer>
)
