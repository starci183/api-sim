import type { ReactElement } from "react"
import type { Metadata } from "next"
import { Page } from "@starci/grammar/common"
import { getTranslations } from "next-intl/server"
import { simMetadata } from "@/modules/metadata"
import { EmailDoorForm } from "@/components/blocks/EmailDoorForm"

/** The document title of the signup page. */
export const appSignupMetadata = async (): Promise<Metadata> => {
    const t = await getTranslations("app.emailAuth.signup")
    return simMetadata(t("title"))
}

/** The signup door of the sign-in, drawn as one Grammar Page (R325). */
export const AppSignupPage = async (_props: Record<string, never>): Promise<ReactElement> => {
    const t = await getTranslations("app.emailAuth.signup")
    return (
        <Page header={{ title: t("title"), breadcrumbs: "root" }} measure="narrow">
            <EmailDoorForm door="signup" />
        </Page>
    )
}
