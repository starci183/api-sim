import { Page, Pane, PaneGrid, PaneSection, Section, Tabs, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"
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
import { VendorLogo } from "@/components/leaves/VendorLogo"
import { PreviewSideDrawer } from "@/features/overlays/PreviewSideDrawer"
import { VendorOtherDrawer } from "@/features/overlays/VendorOtherDrawer"
import type { PreviewFilling, PreviewScreenId, PreviewScreens, VendorHeader } from "@/modules/types"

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
const PHONES: Readonly<Record<Exclude<PreviewScreenId, "dynamics365">, ReactElement>> = {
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

type ScreensProps = { readonly screens: PreviewScreens }

/** The choice of a screen, for a vendor that has several. */
const Screens = ({ screens }: ScreensProps): ReactElement => (
    <Section
        title={screens.title}
        filter={<Tabs kind="filter" label={screens.label} items={screens.items} selectedKey={screens.current} />}
    >
        {null}
    </Section>
)

/** The one frame of every vendor's preview: who is played, the phone in the white pane, and what the app under test received and sent. */
export const VendorPreviewPageBase = ({ props }: VendorPreviewPageBaseProps): ReactElement => {
    const { vendor, screens, quick, calls, desk } = props.filling
    return (
        <Page chrome="panes" header={headOf(props.header)}>
            <PaneGrid label={props.header.title} {...PANES}>
                <Pane area="cast" content="full" scroll label={props.words.cast}>
                    <PaneSection gap="section">
                        <PreviewCast vendor={vendor} quick={quick} hasOther={desk === undefined} />
                        {desk === undefined ? null : <VendorActForm vendor={vendor} only={desk.jobs} />}
                    </PaneSection>
                </Pane>
                <Pane area="openers" content="full">
                    <PaneSection>
                        <PreviewOpeners hasZoom={desk === undefined} />
                        <PreviewSideDrawer side="cast" filling={props.filling} />
                        <PreviewSideDrawer side="traffic" filling={props.filling} />
                    </PaneSection>
                </Pane>
                <Pane area="main" content="full" label={props.header.title}>
                    <PaneSection grow>
                        {screens === null ? null : <Screens screens={screens} />}
                        <VendorAnswer vendor={vendor} />
                        {props.screen === "dynamics365" ? (
                            <VendorDesk vendor={vendor} />
                        ) : (
                            <>
                                <PhoneStage
                                    fit="pane"
                                    tools={<PhoneZoom vendor={vendor} />}
                                    beside={<PreviewTraffic vendor={vendor} calls={calls} />}
                                >
                                    {PHONES[props.screen]}
                                </PhoneStage>
                                <VendorOtherDrawer vendor={vendor} />
                            </>
                        )}
                    </PaneSection>
                </Pane>
                <Pane area="traffic" content="full" scroll label={props.words.traffic}>
                    <PaneSection gap="section">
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
