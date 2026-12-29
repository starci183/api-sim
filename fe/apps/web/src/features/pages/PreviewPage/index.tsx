import { Button, Cluster, Page, Section, Stack } from "@starci/grammar/common"
import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import type { ReactElement } from "react"
import { DemoStories } from "@/components/blocks/DemoStories"
import { FacebookPagePhone } from "@/components/blocks/FacebookPagePhone"
import { InstagramPhone } from "@/components/blocks/InstagramPhone"
import { MessengerPhone } from "@/components/blocks/MessengerPhone"
import { TelegramPhone } from "@/components/blocks/TelegramPhone"
import { ZaloPhone } from "@/components/blocks/ZaloPhone"
import { PhoneStage } from "@/components/frames/PhoneStage"
import type { VendorId } from "@/modules/config"
import { simMetadata } from "@/modules/metadata"
import { settingsTabOf, vendorPreviewHref, vendorTabHref } from "@/modules/routes"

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

/** Every vendor's phone with invented talk in it, and the way to play it. It is open to everyone and stands in no menu; a reader with a session also finds every demo story over the phones. */
export const PreviewPage = async (): Promise<ReactElement> => {
    const t = await getTranslations("preview")
    return (
        <Page measure="full" header={{ title: t("title"), breadcrumbs: "root" }}>
            <Stack gap="region">
                <DemoStories />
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
