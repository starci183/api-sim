import { Cluster, Page, Pane, PaneGrid, PaneSection, Stack, Tabs } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankPhone } from "@/components/blocks/BankPhone"
import { ByRoom } from "@/components/blocks/ByRoom"
import { DemoStories } from "@/components/blocks/DemoStories"
import { DeskAside } from "@/components/blocks/DeskAside"
import { DeskPeople } from "@/components/blocks/DeskPeople"
import { DeskShapeSwitch } from "@/components/blocks/DeskShapeSwitch"
import { DeskStage } from "@/components/blocks/DeskStage"
import { FacebookPagePhone } from "@/components/blocks/FacebookPagePhone"
import { GooglePlacePhone } from "@/components/blocks/GooglePlacePhone"
import { InstagramPhone } from "@/components/blocks/InstagramPhone"
import { MessengerPhone } from "@/components/blocks/MessengerPhone"
import { PhoneHead } from "@/components/blocks/PhoneHead"
import { PhoneZoom } from "@/components/blocks/PhoneZoom"
import { PreviewCast } from "@/components/blocks/PreviewCast"
import { PreviewOpeners } from "@/components/blocks/PreviewOpeners"
import { PreviewTraffic } from "@/components/blocks/PreviewTraffic"
import { SepayListPhone } from "@/components/blocks/SepayListPhone"
import { StoryPhone } from "@/components/blocks/StoryPhone"
import { TelegramPhone } from "@/components/blocks/TelegramPhone"
import { TikTokPhone } from "@/components/blocks/TikTokPhone"
import { VendorActForm } from "@/components/blocks/VendorActForm"
import { VendorAnswer } from "@/components/blocks/VendorAnswer"
import { VendorControls } from "@/components/blocks/VendorControls"
import { VendorScenario } from "@/components/blocks/VendorScenario"
import { WebhookNotice } from "@/components/blocks/WebhookNotice"
import { ZaloPhone } from "@/components/blocks/ZaloPhone"
import { VendorHead } from "@/components/composites/VendorHead"
import { PhoneStage } from "@/components/frames/PhoneStage"
import { PreviewSideDrawer } from "@/features/overlays/PreviewSideDrawer"
import { VendorOtherDrawer } from "@/features/overlays/VendorOtherDrawer"
import { besideOf, panesOf } from "@/modules/preview-layout"
import type { PreviewDesk, PreviewFilling, PreviewScreenId, PreviewScreens, VendorPreviewView } from "@/modules/types"

/** Props for {@link VendorPreviewPageBase}. */
export type VendorPreviewPageBaseProps = { readonly props: VendorPreviewView }

/** The phone of each screen; it reads the vendor's data itself. */
const PHONES: Readonly<Partial<Record<PreviewScreenId, ReactElement>>> = {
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

type ScreensProps = { readonly screens: PreviewScreens }
/** The choice of a screen, for a vendor that has several. */
const Screens = ({ screens }: ScreensProps): ReactElement => (
    <Tabs kind="filter" label={screens.label} items={screens.items} selectedKey={screens.current} />
)

type FillingProps = { readonly filling: PreviewFilling }
type CastSideProps = FillingProps & {
    readonly isOnGrey: boolean
    /** One half of it, where the phone stands between the two; both when left out. */
    readonly part?: "people" | "acts"
}
/** Who is played, and the jobs that stand beside the vendor's app. */
const CastSide = ({ filling, isOnGrey, part }: CastSideProps): ReactElement => {
    const { vendor, screens, quick, desk } = filling
    const { jobs, hasPeople, asksWho } = besideOf(desk)
    return (
        <>
            {hasPeople ? (
                <PreviewCast
                    vendor={vendor}
                    quick={quick}
                    hasOwner={screens?.current === "facebook"}
                    isPersonless={filling.isPersonless === true}
                    hasOther={desk === undefined}
                    {...(part === undefined ? {} : { part: part === "acts" ? "quick" : "people" })}
                />
            ) : null}
            {jobs === undefined || part === "people" ? null : (
                <VendorActForm vendor={vendor} only={jobs} asksWho={asksWho} isOnGrey={isOnGrey} />
            )}
            {desk === undefined || part === "people" ? null : <DeskAside vendor={vendor} start={desk.start} />}
        </>
    )
}

/** The vendor's phone under its own line; on it too stands what only shows while it is enlarged. */
const Phone = ({ props }: VendorPreviewPageBaseProps): ReactElement => {
    const { vendor, desk, screens, isPersonless } = props.filling
    const stage = {
        tools: <PhoneZoom vendor={vendor} />,
        stories: <DemoStories vendor={vendor} />,
        beside: <PreviewTraffic vendor={vendor} calls={props.calls} />,
    }
    return (
        <Stack gap="row">
            <Cluster gap="inline" justify="between">
                <PhoneHead hasPerson={isPersonless !== true && (desk === undefined || desk.usesPlayed === true)} />
                <PhoneZoom vendor={vendor} />
            </Cluster>
            {screens === null ? null : <Screens screens={screens} />}
            {desk === undefined ? (
                <PhoneStage fit="screen" hasTabs={screens !== null} {...stage}>
                    <StoryPhone vendor={vendor} own={PHONES[props.screen]} phones={PHONES} />
                </PhoneStage>
            ) : (
                <PhoneStage fit="screen" hasTabs={screens !== null} frame={desk.skin} {...stage}>
                    <DeskStage vendor={vendor} start={desk.start} usesPlayed={desk.usesPlayed} />
                </PhoneStage>
            )}
        </Stack>
    )
}

/** One column: what the app answered wrongly, who is played, then the phone; what is sent from it and the app side follow. */
const PhoneColumn = ({ props }: VendorPreviewPageBaseProps): ReactElement => {
    const { filling, calls } = props
    const { vendor, desk } = filling
    const { hasNoCast } = besideOf(desk)
    return (
        <PaneSection gap="section">
            <VendorScenario vendor={vendor} part="warning" />
            <PreviewTraffic vendor={vendor} calls={calls} part="failure" />
            {hasNoCast ? null : <CastSide filling={filling} isOnGrey={false} part="people" />}
            <Phone props={props} />
            {hasNoCast ? null : <CastSide filling={filling} isOnGrey={false} part="acts" />}
            <WebhookNotice vendor={vendor} />
            <PreviewTraffic vendor={vendor} calls={calls} part="list" />
            <DemoStories vendor={vendor} follows />
            <VendorControls vendor={vendor} />
        </PaneSection>
    )
}

/** Beside a phone: what the app under test received and sent, and the tools that are rarely needed. */
const PhoneSide = ({ props }: VendorPreviewPageBaseProps): ReactElement => {
    const { filling, calls } = props
    const { vendor, desk } = filling
    return (
        <>
            <VendorScenario vendor={vendor} part="field" />
            <VendorScenario vendor={vendor} part="warning" />
            <WebhookNotice vendor={vendor} />
            <PreviewTraffic vendor={vendor} calls={calls} />
            {besideOf(desk).hasNoCast ? <DemoStories vendor={vendor} follows /> : null}
            <VendorControls vendor={vendor} />
        </>
    )
}

/** The phone is all this band of the white pane holds. */
const PhoneBand = ({ props }: VendorPreviewPageBaseProps): ReactElement => (
    <PaneSection>
        <Phone props={props} />
    </PaneSection>
)

type DeskProps = VendorPreviewPageBaseProps & { readonly desk: PreviewDesk }
/** What stands in the middle for a desk in a window: who is at it, then the vendor's own look of it. */
const Desk = ({ props, desk }: DeskProps): ReactElement => {
    const { vendor } = props.filling
    return (
        <>
            <DeskPeople />
            <DeskShapeSwitch vendor={vendor} />
            <PhoneStage
                fit="pane"
                frame={desk.skin}
                tools={<PhoneZoom vendor={vendor} />}
                stories={<DemoStories vendor={vendor} />}
                beside={<PreviewTraffic vendor={vendor} calls={props.calls} />}
            >
                <DeskStage vendor={vendor} start={desk.start} usesPlayed={desk.usesPlayed} />
            </PhoneStage>
        </>
    )
}

/** Where the desk stands alone: the buttons that open the rest over it, and the screens. */
const NarrowDesk = ({ props, desk }: DeskProps): ReactElement => {
    const { filling, calls } = props
    return (
        <>
            <PreviewOpeners />
            <PreviewSideDrawer filling={filling} calls={calls} />
            {filling.screens === null ? null : <Screens screens={filling.screens} />}
            <Desk props={props} desk={desk} />
        </>
    )
}

/** Beside a desk: the stories, its jobs and what the app under test received and sent. */
const DeskSide = ({ props, desk }: DeskProps): ReactElement => {
    const { vendor } = props.filling
    const { jobs, asksWho } = besideOf(desk)
    return (
        <>
            <DemoStories vendor={vendor} part="run" />
            {jobs === undefined ? null : <VendorActForm vendor={vendor} only={jobs} asksWho={asksWho} isOnGrey />}
            <DeskAside vendor={vendor} start={desk.start} />
            <VendorScenario vendor={vendor} part="warning" />
            <WebhookNotice vendor={vendor} />
            <PreviewTraffic vendor={vendor} calls={props.calls} />
            <DemoStories vendor={vendor} part="list" />
            <VendorControls vendor={vendor} />
        </>
    )
}

type HeadProps = VendorPreviewPageBaseProps & { readonly isPhone: boolean }
/** The head of the page: the vendor, that it is simulated and its two tabs; how it answers too, unless the side of the app beside a phone holds it. */
const Head = ({ props, isPhone }: HeadProps): ReactElement => {
    const { header, words, filling } = props
    const hasChoice = isPhone || filling.desk?.skin === "window"
    return (
        <>
            <VendorHead
                vendor={header.vendor}
                title={header.title}
                state={words.note}
                isPhone={isPhone}
                {...(hasChoice
                    ? { control: <VendorScenario vendor={header.vendor} part="field" /> }
                    : { isBetween: true })}
                tabs={{ label: header.tabsLabel, items: header.tabs, selectedKey: header.tabs[0]?.id ?? null }}
            />
            <VendorAnswer vendor={header.vendor} />
        </>
    )
}

/** The one frame of every vendor's preview: who is played on the grey, the vendor's phone or desk on white, and what the app received and sent on the grey. */
export const VendorPreviewPageBase = ({ props }: VendorPreviewPageBaseProps): ReactElement => {
    const { header, words, filling } = props
    const { vendor } = filling
    const atDesk = filling.desk?.skin === "window" ? filling.desk : undefined
    const { hasNoCast } = besideOf(filling.desk)
    return (
        <Page chrome="panes">
            <PaneGrid label={header.title} {...panesOf(atDesk, hasNoCast)}>
                {hasNoCast ? null : (
                    <Pane area="cast" content="full" scroll label={words.cast}>
                        <ByRoom
                            narrow={null}
                            wide={
                                <PaneSection gap="section">
                                    <CastSide filling={filling} isOnGrey />
                                    <DemoStories vendor={vendor} follows />
                                </PaneSection>
                            }
                        />
                    </Pane>
                )}
                {/* a window fills the height the pane has left; the rest is read down the pane */}
                <Pane
                    area="main"
                    content="full"
                    label={header.title}
                    {...(atDesk === undefined ? { scroll: true as const } : { scroll: false as const })}
                >
                    <PaneSection gap="section">
                        <ByRoom wide={<Head props={props} isPhone={false} />} narrow={<Head props={props} isPhone />} />
                    </PaneSection>
                    {atDesk === undefined ? (
                        <ByRoom wide={<PhoneBand props={props} />} narrow={<PhoneColumn props={props} />} />
                    ) : (
                        <PaneSection grow>
                            <ByRoom
                                wide={
                                    <>
                                        {filling.screens === null ? null : <Screens screens={filling.screens} />}
                                        <Desk props={props} desk={atDesk} />
                                    </>
                                }
                                narrow={<NarrowDesk props={props} desk={atDesk} />}
                            />
                        </PaneSection>
                    )}
                    {filling.desk === undefined ? <VendorOtherDrawer vendor={vendor} /> : null}
                </Pane>
                <Pane area="traffic" content="full" scroll label={words.traffic}>
                    <ByRoom
                        narrow={null}
                        wide={
                            <PaneSection gap="section">
                                {atDesk === undefined ? (
                                    <PhoneSide props={props} />
                                ) : (
                                    <DeskSide props={props} desk={atDesk} />
                                )}
                            </PaneSection>
                        }
                    />
                </Pane>
            </PaneGrid>
        </Page>
    )
}
