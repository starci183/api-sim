import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import type { ReactElement } from "react"
import { simMetadata } from "@/modules/metadata"
import { ProfilesPageBase } from "./component"

/** The public props of the profiles page: the address's query. */
type ProfilesPageProps = {
    readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>>
}

/** The document title of this page. */
export const profilesMetadata = async (): Promise<Metadata> =>
    simMetadata((await getTranslations("app.profiles"))("pageTitle"))

/** Choose a profile, or make one. */
export const ProfilesPage = async (props: ProfilesPageProps): Promise<ReactElement> => {
    const t = await getTranslations("app.profiles")
    const next = (await props.searchParams).next
    return (
        <ProfilesPageBase
            props={{
                title: t("pageTitle"),
                description: t("intro"),
                next: typeof next === "string" ? next : "",
            }}
        />
    )
}
