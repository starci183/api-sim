import { Page, Pane, PaneGrid, PaneSection, Tabs, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { DeskAside } from "@/components/blocks/DeskAside"
import { DeskPeople } from "@/components/blocks/DeskPeople"
import { DeskShapeSwitch } from "@/components/blocks/DeskShapeSwitch"
import { DeskStage } from "@/components/blocks/DeskStage"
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
import type {
    PreviewDesk,
    PreviewFilling,
    PreviewScreenId,
    PreviewScreens,
    VendorCalls,
    VendorHeader,
} from "@/modules/types"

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

/** Three columns where there is room; then the phone beside one column, whose two panes share the height and scroll each on its own, so the whole phone is seen in a low window too; then the phone alone, with two buttons that open the rest over it. */
const PANES = {
    areas: { base: ["openers", "main"], medium: ["main cast", "main traffic"], wide: ["cast main traffic"] },
    columns: { base: ["fill"], medium: ["fill", "list"], wide: ["list", "fill", "standard"] },
    rows: { base: ["auto", "fill"], medium: ["fill", "fill"], wide: ["fill"] },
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

type ScreensProps = { readonly screens: PreviewScreens }

/** The choice of a screen, for a vendor that has several. It stands beside the phone and never takes its height. */
const Screens = ({ screens }: ScreensProps): ReactElement => (
    <Tabs kind="filter" label={screens.label} items={screens.items} selectedKey={screens.current} />
)

/** What stands in the middle: the vendor's phone, its own look of a desk, or the shared desk. */
const Middle = ({ props }: VendorPreviewPageBaseProps): ReactElement => {
    const { vendor, desk } = props.filling
    const stage = {
        tools: <PhoneZoom vendor={vendor} />,
        stories: <DemoStories vendor={vendor} />,
        beside: <PreviewTraffic vendor={vendor} calls={props.calls} />,
    }
    if (desk === undefined) {
        return (
            <>
                <PhoneStage fit="pane" {...stage}>
                    <StoryPhone vendor={vendor} own={PHONES[props.screen]} phones={PHONES} />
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
        asksWho: desk?.skin !== undefined && desk.usesPlayed !== true,
        hasNoCast: desk?.skin === "window" || (!hasPeople && desk?.asideJobs === undefined),
    }
}

/** A vendor's own app in the phone has its choice of a screen over it, on the line of the button that enlarges it. */
const isInPhoneOf = (desk: PreviewDesk | undefined): boolean => desk?.skin === "phone"

type CastSideProps = { readonly filling: PreviewFilling }

/** Who is played, and the jobs that stand beside the vendor's app. */
const CastSide = ({ filling }: CastSideProps): ReactElement => {
    const { vendor, screens, quick, desk } = filling
    const { jobs, hasPeople, asksWho } = besideOf(desk)
    return (
        <>
            {screens === null || isInPhoneOf(desk) ? null : <Screens screens={screens} />}
            {hasPeople ? (
                <PreviewCast
                    vendor={vendor}
                    quick={quick}
                    hasOwner={screens?.current === "facebook"}
                    isPersonless={filling.isPersonless === true}
                    hasOther={desk === undefined}
                />
            ) : null}
            {jobs === undefined ? null : <VendorActForm vendor={vendor} only={jobs} asksWho={asksWho} />}
            {desk?.skin === undefined ? null : <DeskAside vendor={vendor} start={desk.start} />}
        </>
    )
}

/** The one frame of every vendor's preview: who is played, the phone in the white pane, and what the app under test received and sent. */
export const VendorPreviewPageBase = ({ props }: VendorPreviewPageBaseProps): ReactElement => {
    const { vendor, screens, desk } = props.filling
    const { calls } = props
    const isWindow = desk?.skin === "window"
    const isInPhone = isInPhoneOf(desk)
    const { jobs, hasPeople, hasNoCast, asksWho } = besideOf(desk)
    return (
        <Page chrome="panes" header={headOf(props.header)}>
            <PaneGrid label={props.header.title} {...(hasNoCast ? WINDOW_PANES : PANES)}>
                {hasNoCast ? null : (
                    <Pane area="cast" content="full">
                        <PaneSection gap="section" scroll={{ label: props.words.cast }}>
                            <CastSide filling={props.filling} />
                        </PaneSection>
                    </Pane>
                )}
                <Pane area="openers" content="full">
                    <PaneSection>
                        {screens === null || isInPhone ? null : <Screens screens={screens} />}
                        <PreviewOpeners
                            hasZoom={desk === undefined || desk.skin !== undefined}
                            hasCast={!hasNoCast}
                            isDesk={desk !== undefined}
                            isStaff={!hasPeople}
                        />
                        {hasNoCast ? null : <PreviewSideDrawer side="cast" filling={props.filling} calls={calls} />}
                        <PreviewSideDrawer side="traffic" filling={props.filling} calls={calls} />
                    </PaneSection>
                </Pane>
                <Pane area="main" content="full" label={screens?.title ?? props.header.title}>
                    <PaneSection grow>
                        {screens !== null && isInPhone ? (
                            <StageBar>
                                <Screens screens={screens} />
                            </StageBar>
                        ) : null}
                        <VendorAnswer vendor={vendor} />
                        {isWindow ? <DeskPeople /> : null}
                        {isWindow ? <DeskShapeSwitch vendor={vendor} /> : null}
                        <Middle props={props} />
                    </PaneSection>
                </Pane>
                <Pane area="traffic" content="full">
                    <PaneSection gap="section" scroll={{ label: props.words.traffic }}>
                        <DemoStories vendor={vendor} part="run" />
                        {isWindow && jobs !== undefined ? (
                            <VendorActForm vendor={vendor} only={jobs} asksWho={asksWho} />
                        ) : null}
                        {isWindow ? <DeskAside vendor={vendor} start={desk.start} /> : null}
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
