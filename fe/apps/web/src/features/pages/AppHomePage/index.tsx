import type { ReactElement } from "react"
import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import { SignInForm } from "@/components/blocks/SignInForm"
import { simMetadata } from "@/modules/metadata"
import type { SearchParams } from "@/modules/workspace"

/** The document title of the sign-in page. */
export const appHomeMetadata = async (): Promise<Metadata> => {
    const t = await getTranslations("app.signIn")
    return simMetadata(t("title"))
}

/** The address of the page: where the reader was going, and whether signing in with Google just failed. */
type AppHomePageProps = { readonly searchParams: SearchParams }

/** The sign-in page. The session is known only in the browser, so the card itself follows it. */
export const AppHomePage = async (props: AppHomePageProps): Promise<ReactElement> => {
    const { next, auth } = await props.searchParams
    return <SignInForm next={typeof next === "string" ? next : undefined} isGoogleFailed={auth === "error"} />
}
