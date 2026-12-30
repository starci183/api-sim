import { Drawer, Stack } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { DemoStories } from "@/components/blocks/DemoStories"
import { DeskAside } from "@/components/blocks/DeskAside"
import { PreviewCast } from "@/components/blocks/PreviewCast"
import { PreviewTraffic } from "@/components/blocks/PreviewTraffic"
import { VendorActForm } from "@/components/blocks/VendorActForm"
import { VendorControls } from "@/components/blocks/VendorControls"
import { VendorScenario } from "@/components/blocks/VendorScenario"
import { WebhookNotice } from "@/components/blocks/WebhookNotice"
import type { PreviewDesk, PreviewFilling, VendorCalls } from "@/modules/types"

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
        {filling.desk?.skin === "window" && filling.desk.asideJobs !== undefined ? (
            <VendorActForm
                vendor={filling.vendor}
                only={filling.desk.asideJobs}
                asksWho={filling.desk.usesPlayed !== true}
            />
        ) : null}
        {filling.desk?.skin === "window" ? <DeskAside vendor={filling.vendor} start={filling.desk.start} /> : null}
        <DemoStories vendor={filling.vendor} part="run" />
        <WebhookNotice vendor={filling.vendor} />
        <PreviewTraffic vendor={filling.vendor} calls={calls} />
        <DemoStories vendor={filling.vendor} part="list" />
        <VendorScenario vendor={filling.vendor} isCompact />
        <VendorControls vendor={filling.vendor} />
    </Stack>
)

type CastSideProps = { readonly filling: PreviewFilling }

type DrawerJobsProps = { readonly vendor: PreviewFilling["vendor"]; readonly desk: PreviewDesk }

/** The jobs of no record: all of them beside the shared desk, beside a skin those it has no button for. */
const DrawerJobs = ({ vendor, desk }: DrawerJobsProps): ReactElement | null => {
    const jobs = desk.skin === undefined ? desk.jobs : desk.asideJobs
    const asksWho = desk.skin !== undefined && desk.usesPlayed !== true
    return jobs === undefined ? null : <VendorActForm vendor={vendor} only={jobs} asksWho={asksWho} />
}

const CastSide = ({ filling }: CastSideProps): ReactElement => (
    <Stack gap="section">
        {filling.desk?.skin === undefined || filling.desk.usesPlayed === true ? (
            <PreviewCast
                vendor={filling.vendor}
                quick={filling.quick}
                hasOwner={filling.screens?.current === "facebook"}
                isPersonless={filling.isPersonless === true}
                hasOther={filling.desk === undefined}
            />
        ) : null}
        {filling.desk === undefined ? null : <DrawerJobs vendor={filling.vendor} desk={filling.desk} />}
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
        {props.side === "cast" ? (
            <CastSide filling={props.filling} />
        ) : (
            <TrafficSide filling={props.filling} calls={props.calls} />
        )}
    </Drawer>
)
