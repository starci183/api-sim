import type { ReactElement } from "react"
import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import { SignUpForm } from "@/components/blocks/SignUpForm"
import { simMetadata } from "@/modules/metadata"
import type { SearchParams } from "@/modules/workspace"

/** The document title of the sign-up page. */
export const appSignupMetadata = async (): Promise<Metadata> => {
    const t = await getTranslations("app.signUp")
    return simMetadata(t("title"))
}

/** The address of the page: where the reader was going. */
type AppSignupPageProps = { readonly searchParams: SearchParams }

/** The sign-up page: a new account goes straight into the tool. */
export const AppSignupPage = async (props: AppSignupPageProps): Promise<ReactElement> => {
    const { next } = await props.searchParams
    return <SignUpForm next={typeof next === "string" ? next : undefined} />
}
