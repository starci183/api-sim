import { getTranslations } from "next-intl/server"
import type { ReactElement, ReactNode } from "react"
import { AccessGate } from "@/components/blocks/AccessGate"
import { EntryShell } from "@/components/frames/EntryShell"
import { APP_ROUTES } from "@/modules/routes"

type EntryLayoutProps = { readonly content: ReactNode }

/** The frame of the sign-in and sign-up pages: the warning strip, the picture and the gate, with none of the places a reader cannot open yet. */
export const EntryLayout = async (props: EntryLayoutProps): Promise<ReactElement> => {
    const t = await getTranslations("app")
    return (
        <EntryShell
            warning={t("shell.warning")}
            label={t("entry.label")}
            brand={t("landing.brand")}
            homeHref={APP_ROUTES.home}
            footnote={t("entry.footnote")}
        >
            <AccessGate />
            {props.content}
        </EntryShell>
    )
}
