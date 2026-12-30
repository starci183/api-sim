import { Page, Pane, PaneGrid, PaneSection, Section, Tabs, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { DeskShapeSwitch } from "@/components/blocks/DeskShapeSwitch"
import { DeskStage } from "@/components/blocks/DeskStage"
import { DeskAside } from "@/components/blocks/DeskAside"
import { DeskPeople } from "@/components/blocks/DeskPeople"
import { PhoneZoom } from "@/components/blocks/PhoneZoom"
import { FacebookPagePhone } from "@/components/blocks/FacebookPagePhone"
import { InstagramPhone } from "@/components/blocks/InstagramPhone"
import { MessengerPhone } from "@/components/blocks/MessengerPhone"
import { PreviewCast } from "@/components/blocks/PreviewCast"
import { PreviewOpeners } from "@/components/blocks/PreviewOpeners"
import { PreviewTraffic } from "@/components/blocks/PreviewTraffic"
import { VendorAnswer } from "@/components/blocks/VendorAnswer"
import { VendorActForm } from "@/components/blocks/VendorActForm"
import { VendorDesk } from "@/components/blocks/VendorDesk"
import { VendorControls } from "@/components/blocks/VendorControls"
import { VendorScenario } from "@/components/blocks/VendorScenario"
import { WebhookNotice } from "@/components/blocks/WebhookNotice"
import { ZaloPhone } from "@/components/blocks/ZaloPhone"
import { PhoneStage } from "@/components/frames/PhoneStage"
import { StageBar } from "@/components/frames/StageBar"
import { VendorLogo } from "@/components/leaves/VendorLogo"
import { PreviewSideDrawer } from "@/features/overlays/PreviewSideDrawer"
import { VendorOtherDrawer } from "@/features/overlays/VendorOtherDrawer"
import type { PreviewDesk, PreviewFilling, PreviewScreenId, PreviewScreens, VendorHeader } from "@/modules/types"

/** The names of the panes for a screen reader. */
export interface VendorPreviewWords {
    readonly cast: string
    readonly traffic: string
}

/** What the preview of a vendor is drawn from. */
export interface VendorPreviewView {
    readonly screen: PreviewScreenId
    readonly header: VendorHeader
    readonly words: VendorPreviewWords
    readonly filling: PreviewFilling
}

/** Props for {@link VendorPreviewPageBase}. */
export type VendorPreviewPageBaseProps = { readonly props: VendorPreviewView }

/** The phone of each screen; it reads the vendor's data itself. */
const PHONES: Readonly<Partial<Record<PreviewScreenId, ReactElement>>> = {
    zalo: <ZaloPhone isLive />,
    messenger: <MessengerPhone isLive />,
    instagram: <InstagramPhone isLive />,
    facebook: <FacebookPagePhone isLive />,
}

/** Three columns where there is room; then the phone beside one column; then the phone alone, with two buttons that open the rest over it. */
const PANES = {
    areas: { base: ["openers", "main"], medium: ["main cast", "main traffic"], wide: ["cast main traffic"] },
    columns: { base: ["fill"], medium: ["fill", "list"], wide: ["list", "fill", "standard"] },
    rows: { base: ["auto", "fill"], medium: ["auto", "fill"], wide: ["fill"] },
} as const

/** A browser window needs the width: the people stand over it and the column of the person falls away. */
const WINDOW_PANES = {
    areas: { base: ["openers", "main"], medium: ["main traffic"], wide: ["main traffic"] },
    columns: { base: ["fill"], medium: ["fill", "list"], wide: ["fill", "standard"] },
    rows: { base: ["auto", "fill"], medium: ["fill"], wide: ["fill"] },
} as const

/** The name beside the logo, then the two tabs. */
const headOf = (header: VendorHeader) => ({
    title: (
        <Text as="span" role="title.page" startContent={<VendorLogo vendor={header.vendor} size={20} />}>
            {header.title}
        </Text>
    ),
    breadcrumbs: "root" as const,
    tabs: { label: header.tabsLabel, items: header.tabs, selectedKey: header.tabs[0]?.id ?? null },
})

type ScreensProps = { readonly screens: PreviewScreens; readonly isOverPhone: boolean }

/** The choice of a screen, for a vendor that has several. */
const Screens = ({ screens, isOverPhone }: ScreensProps): ReactElement => {
    const choice = <Tabs kind="filter" label={screens.label} items={screens.items} selectedKey={screens.current} />
    // over a vendor's own app the choice has no caption: it would push the phone down
    if (isOverPhone) return <StageBar>{choice}</StageBar>
    return (
        <Section title={screens.title} filter={choice}>
            {null}
        </Section>
    )
}

/** What stands in the middle: the vendor's phone, its own look of a desk, or the shared desk. */
const Middle = ({ props }: VendorPreviewPageBaseProps): ReactElement => {
    const { vendor, calls, desk } = props.filling
    const stage = { tools: <PhoneZoom vendor={vendor} />, beside: <PreviewTraffic vendor={vendor} calls={calls} /> }
    if (desk === undefined) {
        return (
            <>
                <PhoneStage fit="pane" {...stage}>
                    {PHONES[props.screen]}
                </PhoneStage>
                <VendorOtherDrawer vendor={vendor} />
            </>
        )
    }
    if (desk.skin === undefined) return <VendorDesk vendor={vendor} />
    return (
        <PhoneStage fit="pane" frame={desk.skin} {...stage}>
            <DeskStage vendor={vendor} start={desk.start} usesPlayed={desk.usesPlayed} />
        </PhoneStage>
    )
}

/**
 * What stands beside the middle. Beside a skin stand the people only where its screen follows one, else only the jobs
 * it has no button for; a window takes their column.
 */
const besideOf = (desk: PreviewDesk | undefined) => {
    const hasPeople = desk?.skin === undefined || desk.usesPlayed === true
    return {
        jobs: desk?.skin === undefined ? desk?.jobs : desk.asideJobs,
        hasPeople,
        hasNoCast: desk?.skin === "window" || (!hasPeople && desk?.asideJobs === undefined),
    }
}

/** The one frame of every vendor's preview: who is played, the phone in the white pane, and what the app under test received and sent. */
export const VendorPreviewPageBase = ({ props }: VendorPreviewPageBaseProps): ReactElement => {
    const { vendor, screens, quick, calls, desk } = props.filling
    const isWindow = desk?.skin === "window"
    const { jobs, hasPeople, hasNoCast } = besideOf(desk)
    return (
        <Page chrome="panes" header={headOf(props.header)}>
            <PaneGrid label={props.header.title} {...(hasNoCast ? WINDOW_PANES : PANES)}>
                {hasNoCast ? null : (
                    <Pane area="cast" content="full" scroll label={props.words.cast}>
                        <PaneSection gap="section">
                            {hasPeople ? (
                                <PreviewCast vendor={vendor} quick={quick} hasOther={desk === undefined} />
                            ) : null}
                            {jobs === undefined ? null : <VendorActForm vendor={vendor} only={jobs} />}
                            {desk?.skin === undefined ? null : <DeskAside vendor={vendor} start={desk.start} />}
                        </PaneSection>
                    </Pane>
                )}
                <Pane area="openers" content="full">
                    <PaneSection>
                        <PreviewOpeners
                            hasZoom={desk === undefined || desk.skin !== undefined}
                            hasCast={!hasNoCast}
                            isDesk={desk !== undefined}
                            isStaff={!hasPeople}
                        />
                        {hasNoCast ? null : <PreviewSideDrawer side="cast" filling={props.filling} />}
                        <PreviewSideDrawer side="traffic" filling={props.filling} />
                    </PaneSection>
                </Pane>
                <Pane area="main" content="full" label={props.header.title}>
                    <PaneSection grow>
                        {screens === null ? null : <Screens screens={screens} isOverPhone={desk?.skin === "phone"} />}
                        <VendorAnswer vendor={vendor} />
                        {isWindow ? <DeskPeople /> : null}
                        {isWindow ? <DeskShapeSwitch vendor={vendor} /> : null}
                        <Middle props={props} />
                    </PaneSection>
                </Pane>
                <Pane area="traffic" content="full" scroll label={props.words.traffic}>
                    <PaneSection gap="section">
                        {isWindow && jobs !== undefined ? <VendorActForm vendor={vendor} only={jobs} /> : null}
                        {isWindow ? <DeskAside vendor={vendor} start={desk.start} /> : null}
                        <WebhookNotice vendor={vendor} />
                        <PreviewTraffic vendor={vendor} calls={calls} />
                        <VendorScenario vendor={vendor} isCompact />
                        <VendorControls vendor={vendor} />
                    </PaneSection>
                </Pane>
            </PaneGrid>
        </Page>
    )
}
