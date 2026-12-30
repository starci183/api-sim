import { Page, Pane, PaneGrid, PaneSection, Tabs, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { FacebookPagePhone } from "@/components/blocks/FacebookPagePhone"
import { InstagramPhone } from "@/components/blocks/InstagramPhone"
import { MessengerPhone } from "@/components/blocks/MessengerPhone"
import { BankPhone } from "@/components/blocks/BankPhone"
import { GooglePlacePhone } from "@/components/blocks/GooglePlacePhone"
import { PhoneZoom } from "@/components/blocks/PhoneZoom"
import { DemoStories } from "@/components/blocks/DemoStories"
import { PreviewCast } from "@/components/blocks/PreviewCast"
import { PreviewOpeners } from "@/components/blocks/PreviewOpeners"
import { PreviewTraffic } from "@/components/blocks/PreviewTraffic"
import { TelegramPhone } from "@/components/blocks/TelegramPhone"
import { SepayListPhone } from "@/components/blocks/SepayListPhone"
import { StoryPhone } from "@/components/blocks/StoryPhone"
import { TikTokPhone } from "@/components/blocks/TikTokPhone"
import { VendorAnswer } from "@/components/blocks/VendorAnswer"
import { VendorControls } from "@/components/blocks/VendorControls"
import { VendorScenario } from "@/components/blocks/VendorScenario"
import { WebhookNotice } from "@/components/blocks/WebhookNotice"
import { ZaloPhone } from "@/components/blocks/ZaloPhone"
import { PhoneStage } from "@/components/frames/PhoneStage"
import { VendorLogo } from "@/components/leaves/VendorLogo"
import { PreviewSideDrawer } from "@/features/overlays/PreviewSideDrawer"
import { VendorOtherDrawer } from "@/features/overlays/VendorOtherDrawer"
import type { PreviewFilling, PreviewScreenId, PreviewScreens, VendorCalls, VendorHeader } from "@/modules/types"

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
    /** What the calls of the app are named at every vendor a story may reach. */
    readonly calls: VendorCalls
}

/** Props for {@link VendorPreviewPageBase}. */
export type VendorPreviewPageBaseProps = { readonly props: VendorPreviewView }

/** The phone of each screen; it reads the vendor's data itself. */
const PHONES: Readonly<Record<PreviewScreenId, ReactElement>> = {
    telegram: <TelegramPhone isLive />,
    zalo: <ZaloPhone isLive />,
    messenger: <MessengerPhone isLive />,
    instagram: <InstagramPhone isLive />,
    facebook: <FacebookPagePhone isLive />,
    sepay: <BankPhone />,
    "sepay-shop": <SepayListPhone />,
    google: <GooglePlacePhone />,
    tiktok: <TikTokPhone />,
}

/** Three columns where there is room; then the phone beside one column, whose two panes share the height and scroll each on its own, so the whole phone is seen in a low window too; then the phone alone, with two buttons that open the rest over it. */
const PANES = {
    areas: { base: ["openers", "main"], medium: ["main cast", "main traffic"], wide: ["cast main traffic"] },
    columns: { base: ["fill"], medium: ["fill", "list"], wide: ["list", "fill", "standard"] },
    rows: { base: ["auto", "fill"], medium: ["fill", "fill"], wide: ["fill"] },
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

/** The choice of a screen, for a vendor that has several. It stands beside the phone and never takes its height. */
const Screens = ({ screens }: ScreensProps): ReactElement => (
    <Tabs kind="filter" label={screens.label} items={screens.items} selectedKey={screens.current} />
)

/** The one frame of every vendor's preview: who is played, the phone in the white pane, and what the app under test received and sent. */
export const VendorPreviewPageBase = ({ props }: VendorPreviewPageBaseProps): ReactElement => {
    const { vendor, screens, quick } = props.filling
    const { calls } = props
    return (
        <Page chrome="panes" header={headOf(props.header)}>
            <PaneGrid label={props.header.title} {...PANES}>
                <Pane area="cast" content="full">
                    <PaneSection gap="section" scroll={{ label: props.words.cast }}>
                        {screens === null ? null : <Screens screens={screens} />}
                        <PreviewCast
                            vendor={vendor}
                            quick={quick}
                            hasOwner={screens?.current === "facebook"}
                            isPersonless={props.filling.isPersonless === true}
                        />
                    </PaneSection>
                </Pane>
                <Pane area="openers" content="full">
                    <PaneSection>
                        {screens === null ? null : <Screens screens={screens} />}
                        <PreviewOpeners />
                        <PreviewSideDrawer side="cast" filling={props.filling} calls={calls} />
                        <PreviewSideDrawer side="traffic" filling={props.filling} calls={calls} />
                    </PaneSection>
                </Pane>
                <Pane area="main" content="full" label={screens?.title ?? props.header.title}>
                    <PaneSection grow>
                        <VendorAnswer vendor={vendor} />
                        <PhoneStage
                            fit="pane"
                            tools={<PhoneZoom vendor={vendor} />}
                            stories={<DemoStories vendor={vendor} />}
                            beside={<PreviewTraffic vendor={vendor} calls={calls} />}
                        >
                            <StoryPhone vendor={vendor} own={PHONES[props.screen]} phones={PHONES} />
                        </PhoneStage>
                        <VendorOtherDrawer vendor={vendor} />
                    </PaneSection>
                </Pane>
                <Pane area="traffic" content="full">
                    <PaneSection gap="section" scroll={{ label: props.words.traffic }}>
                        <DemoStories vendor={vendor} part="run" />
                        <WebhookNotice vendor={vendor} />
                        <PreviewTraffic vendor={vendor} calls={calls} />
                        <DemoStories vendor={vendor} part="list" />
                        <VendorScenario vendor={vendor} isCompact />
                        <VendorControls vendor={vendor} />
                    </PaneSection>
                </Pane>
            </PaneGrid>
        </Page>
    )
}
