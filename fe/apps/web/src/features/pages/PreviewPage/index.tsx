import { Cluster, Page, Section, Stack } from "@starci/grammar/common"
import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import type { ReactElement } from "react"
import { DemoStories } from "@/components/blocks/DemoStories"
import { FacebookPagePhone } from "@/components/blocks/FacebookPagePhone"
import { InstagramPhone } from "@/components/blocks/InstagramPhone"
import { MessengerPhone } from "@/components/blocks/MessengerPhone"
import { ZaloPhone } from "@/components/blocks/ZaloPhone"
import { PhoneStage } from "@/components/frames/PhoneStage"
import { simMetadata } from "@/modules/metadata"

/** The document title of this page. */
export const previewMetadata = async (): Promise<Metadata> => simMetadata((await getTranslations("preview"))("title"))

/** Every vendor's phone with invented talk in it. It is open to everyone and stands in no menu; a reader with a session also finds every demo story over the phones. */
export const PreviewPage = async (): Promise<ReactElement> => {
    const t = await getTranslations("preview")
    return (
        <Page measure="full" header={{ title: t("title"), breadcrumbs: "root" }}>
            <Stack gap="region">
                <DemoStories />
                <Cluster gap="section" align="start">
                    <Section title={t("zalo.title")}>
                        <PhoneStage fit="width">
                            <ZaloPhone />
                        </PhoneStage>
                    </Section>
                    <Section title={t("messenger.title")}>
                        <PhoneStage fit="width">
                            <MessengerPhone />
                        </PhoneStage>
                    </Section>
                    <Section title={t("instagram.title")}>
                        <PhoneStage fit="width">
                            <InstagramPhone />
                        </PhoneStage>
                    </Section>
                    <Section title={t("page.title")}>
                        <PhoneStage fit="width">
                            <FacebookPagePhone />
                        </PhoneStage>
                    </Section>
                </Cluster>
            </Stack>
        </Page>
    )
}
