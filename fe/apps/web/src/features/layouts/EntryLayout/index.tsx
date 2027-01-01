import { getTranslations } from "next-intl/server"
import type { ReactElement, ReactNode } from "react"
import { AccessGate } from "@/components/blocks/AccessGate"
import { EntryLanguage } from "@/components/blocks/EntryLanguage"
import { EntryShell } from "@/components/frames/EntryShell"

type EntryLayoutProps = { readonly content: ReactNode }

/** The frame of the sign-in and sign-up pages: the gate, the form and the languages under it, with none of the places a reader cannot open yet. */
export const EntryLayout = async (props: EntryLayoutProps): Promise<ReactElement> => {
    const t = await getTranslations("app.entry")
    return (
        <EntryShell label={t("label")} footer={<EntryLanguage />}>
            <AccessGate />
            {props.content}
        </EntryShell>
    )
}
