import { Page, Pane, PaneGrid, PaneSection, Stack, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ByVendorRead } from "@/components/blocks/ByVendorRead"
import { DeskStage } from "@/components/blocks/DeskStage"
import { GooglePlacePhone } from "@/components/blocks/GooglePlacePhone"
import { MessengerPhone } from "@/components/blocks/MessengerPhone"
import { SepayListPhone } from "@/components/blocks/SepayListPhone"
import { TelegramPhone } from "@/components/blocks/TelegramPhone"
import { TikTokPhone } from "@/components/blocks/TikTokPhone"
import { VendorControls } from "@/components/blocks/VendorControls"
import { VendorHooks } from "@/components/blocks/VendorHooks"
import { VendorScenario } from "@/components/blocks/VendorScenario"
import { VendorSettingsForm } from "@/components/blocks/VendorSettingsForm"
import { VendorTitle } from "@/components/blocks/VendorTitle"
import { ZaloPhone } from "@/components/blocks/ZaloPhone"
import { PhoneStage } from "@/components/frames/PhoneStage"
import { VendorColumn } from "@/components/frames/VendorColumn"
import { VendorSettings } from "@/components/frames/VendorSettings"
import { VENDORS, type VendorId } from "@/modules/config"
import type { VendorHeader } from "@/modules/types"

/** Props for {@link VendorSetupPageBase}. */
export type VendorSetupPageBaseProps = { readonly props: VendorHeader }

/** The phone beside the settings of each, on the shop on screen; a vendor seen in a browser window has no room here. */
const PHONES: Readonly<Partial<Record<VendorId, ReactElement>>> = {
    zalo: <ZaloPhone opensAtTop />,
    meta: <MessengerPhone opensAtTop />,
    telegram: <TelegramPhone />,
    sepay: <SepayListPhone />,
    google: <GooglePlacePhone />,
    tiktok: <TikTokPhone />,
    agoda: <DeskStage vendor="agoda" usesPlayed />,
    booking: <DeskStage vendor="booking" usesPlayed />,
    expedia: <DeskStage vendor="expedia" usesPlayed />,
    kiotviet: <DeskStage vendor="kiotviet" />,
    sapo: <DeskStage vendor="sapo" />,
    traveloka: <DeskStage vendor="traveloka" usesPlayed />,
    trip: <DeskStage vendor="trip" usesPlayed />,
}

/** The settings, and beside them the phone where there is room for both. */
const WITH_PHONE = {
    areas: { base: ["main"], wide: ["main aside"] },
    columns: { base: ["fill"], wide: ["fill", "standard"] },
} as const

/** What a vendor is set to, read down one column, beside its live phone where it has one. */
export const VendorSetupPageBase = ({ props }: VendorSetupPageBaseProps): ReactElement => {
    const { vendor } = props
    const phone = PHONES[vendor]
    const page = (beside: ReactElement | undefined): ReactElement => (
        <Page chrome="panes">
            <PaneGrid label={props.title} {...(beside === undefined ? { areas: ["main"] } : WITH_PHONE)}>
                <Pane area="main" content="full" scroll label={props.title}>
                    <PaneSection gap="section">
                        <VendorColumn>
                            <VendorTitle header={props} />
                            <VendorSettings
                                connect={
                                    <Stack gap="section">
                                        <VendorSettingsForm vendor={vendor} part="connect" />
                                        {/* the addresses the app registered by call */}
                                        {VENDORS[vendor].registersWebhooksByCall ? (
                                            <VendorHooks vendor={vendor} />
                                        ) : null}
                                    </Stack>
                                }
                                scenario={<VendorScenario vendor={vendor} />}
                                more={<VendorSettingsForm vendor={vendor} part="more" />}
                                controls={<VendorControls vendor={vendor} isListed />}
                            />
                        </VendorColumn>
                    </PaneSection>
                </Pane>
                {beside === undefined ? null : (
                    <Pane area="aside" content="full" label={props.previewTitle}>
                        <PaneSection grow>
                            <Text role="title.section">{props.previewTitle}</Text>
                            <PhoneStage fit="pane" place="top">
                                {beside}
                            </PhoneStage>
                        </PaneSection>
                    </Pane>
                )}
            </PaneGrid>
        </Page>
    )
    // a vendor that cannot be read shows nothing beside, and the white pane takes the width
    return <ByVendorRead vendor={vendor} read={page(phone)} unreachable={page(undefined)} />
}
