import { Page } from "@starci/grammar/common"
import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import type { ReactElement } from "react"
import { AssistantSamples } from "@/components/blocks/AssistantSamples"
import { LandingHero } from "@/components/blocks/LandingHero"
import { VendorSamples } from "@/components/blocks/VendorSamples"
import { simMetadata } from "@/modules/metadata"

/** The document title and description of the landing page, in the requested language. */
export const landingMetadata = async (): Promise<Metadata> => {
    const t = await getTranslations("app.landing")
    return { ...simMetadata(t("title")), description: t("description") }
}

/** The public page at "/": what the tool is, what each vendor sends and what an AI can do with it. Open to everyone, reads no data. */
export const LandingPage = (): ReactElement => (
    <Page>
        <LandingHero />
        <VendorSamples />
        <AssistantSamples />
    </Page>
)
