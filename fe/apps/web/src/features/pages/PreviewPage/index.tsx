import { Button, Cluster, Grid, Page, Section, Stack } from "@starci/grammar/common"
import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import type { ReactElement } from "react"
import { BankPhone } from "@/components/blocks/BankPhone"
import { DemoStories } from "@/components/blocks/DemoStories"
import { DeskStage } from "@/components/blocks/DeskStage"
import { VendorDesk } from "@/components/blocks/VendorDesk"
import { FacebookPagePhone } from "@/components/blocks/FacebookPagePhone"
import { GooglePlacePhone } from "@/components/blocks/GooglePlacePhone"
import { InstagramPhone } from "@/components/blocks/InstagramPhone"
import { MessengerPhone } from "@/components/blocks/MessengerPhone"
import { PreviewTraffic } from "@/components/blocks/PreviewTraffic"
import { SepayListPhone } from "@/components/blocks/SepayListPhone"
import { StoryPhone } from "@/components/blocks/StoryPhone"
import { StoryBoard } from "@/components/blocks/StoryBoard"
import { TelegramPhone } from "@/components/blocks/TelegramPhone"
import { TikTokPhone } from "@/components/blocks/TikTokPhone"
import { ZaloPhone } from "@/components/blocks/ZaloPhone"
import { PhoneStage } from "@/components/frames/PhoneStage"
import type { VendorId } from "@/modules/config"
import { simMetadata } from "@/modules/metadata"
import { readVendorCalls } from "@/modules/preview"
import { settingsTabOf, vendorPreviewHref, vendorTabHref } from "@/modules/routes"
import type { PreviewScreenId } from "@/modules/types"

/** The document title of this page. */
export const previewMetadata = async (): Promise<Metadata> => simMetadata((await getTranslations("preview"))("title"))

/** One phone of this page. */
interface SamplePhone {
    readonly id: string
    readonly vendor: VendorId
    readonly href: string
    readonly phone: ReactElement
}

/** The phones that hold a sample talk of their own, each with the vendor it belongs to and the address of its own preview. */
const PHONES = [
    { id: "zalo", vendor: "zalo", href: vendorPreviewHref("zalo"), phone: <ZaloPhone /> },
    { id: "messenger", vendor: "meta", href: vendorPreviewHref("meta"), phone: <MessengerPhone /> },
    { id: "instagram", vendor: "meta", href: `${vendorPreviewHref("meta")}/instagram`, phone: <InstagramPhone /> },
    { id: "page", vendor: "meta", href: `${vendorPreviewHref("meta")}/facebook`, phone: <FacebookPagePhone /> },
    { id: "telegram", vendor: "telegram", href: vendorPreviewHref("telegram"), phone: <TelegramPhone /> },
] as const satisfies ReadonlyArray<SamplePhone>

/** The live phones a story is seen on, one at a time. */
const STORY_PHONES: Readonly<Record<PreviewScreenId, ReactElement>> = {
    telegram: <TelegramPhone isLive />,
    zalo: <ZaloPhone isLive />,
    messenger: <MessengerPhone isLive />,
    instagram: <InstagramPhone isLive />,
    facebook: <FacebookPagePhone isLive />,
    sepay: <BankPhone />,
    "sepay-shop": <SepayListPhone />,
    google: <GooglePlacePhone />,
    tiktok: <TikTokPhone />,
    dynamics365: <DeskStage vendor="dynamics365" isInPhone />,
    kiotviet: <DeskStage vendor="kiotviet" isInPhone />,
    haravan: <DeskStage vendor="haravan" isInPhone />,
    sapo: <DeskStage vendor="sapo" isInPhone />,
    agoda: <DeskStage vendor="agoda" usesPlayed isInPhone />,
    expedia: <VendorDesk vendor="expedia" />,
    misa: <DeskStage vendor="misa" isInPhone />,
    trip: <DeskStage vendor="trip" usesPlayed isInPhone />,
    traveloka: <DeskStage vendor="traveloka" usesPlayed isInPhone />,
    booking: <DeskStage vendor="booking" usesPlayed isInPhone />,
    "booking-guest": <DeskStage vendor="booking" start="guest" usesPlayed isInPhone />,
}

/** Every vendor's phone with invented talk in it, and the way to play it. It is open to everyone and stands in no menu; a reader with a session also finds every demo story over the phones, and the one that plays beside its phone and what the app received. */
export const PreviewPage = async (): Promise<ReactElement> => {
    const t = await getTranslations("preview")
    const calls = await readVendorCalls()
    return (
        <Page measure="full" header={{ title: t("title"), breadcrumbs: "root" }}>
            <Stack gap="region">
                <StoryBoard
                    board={
                        <Grid
                            kind="featured"
                            leading={<DemoStories part="run" />}
                            featured={
                                <PhoneStage fit="width">
                                    <StoryPhone own={null} phones={STORY_PHONES} />
                                </PhoneStage>
                            }
                            trailing={<PreviewTraffic calls={calls} />}
                        />
                    }
                />
                <DemoStories part="list" />
                <Cluster gap="section" align="start">
                    {PHONES.map(({ id, vendor, href, phone }) => (
                        <Section key={id} title={t(`${id}.title`)}>
                            <Cluster gap="inline">
                                <Button href={href}>{t("open")}</Button>
                                <Button href={vendorTabHref(vendor, settingsTabOf(vendor))}>{t("setup")}</Button>
                            </Cluster>
                            <PhoneStage fit="width">{phone}</PhoneStage>
                        </Section>
                    ))}
                </Cluster>
            </Stack>
        </Page>
    )
}
