import { Cluster, Page, Section } from "@starci/grammar/common"
import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import type { ReactElement } from "react"
import { FacebookPagePhone } from "@/components/blocks/FacebookPagePhone"
import { InstagramPhone } from "@/components/blocks/InstagramPhone"
import { MessengerPhone } from "@/components/blocks/MessengerPhone"
import { ZaloPhone } from "@/components/blocks/ZaloPhone"
import { simMetadata } from "@/modules/metadata"

/** The document title of this page. */
export const previewMetadata = async (): Promise<Metadata> => simMetadata((await getTranslations("preview"))("title"))

/** Every vendor's phone. It is open to everyone and stands in no menu; a guest sees invented talk, a reader with a session the live phones. */
export const PreviewPage = async (): Promise<ReactElement> => {
    const t = await getTranslations("preview")
    return (
        <Page measure="full" header={{ title: t("title"), breadcrumbs: "root" }}>
            <Cluster gap="section" align="start">
                <Section title={t("zalo.title")}>
                    <ZaloPhone />
                </Section>
                <Section title={t("messenger.title")}>
                    <MessengerPhone />
                </Section>
                <Section title={t("instagram.title")}>
                    <InstagramPhone />
                </Section>
                <Section title={t("page.title")}>
                    <FacebookPagePhone />
                </Section>
            </Cluster>
        </Page>
    )
}
