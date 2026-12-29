import { getTranslations } from "next-intl/server"
import type { ReactElement, ReactNode } from "react"
import { AccessGate } from "@/components/blocks/AccessGate"
import { EntryShell } from "@/components/frames/EntryShell"

type EntryLayoutProps = { readonly content: ReactNode }

/** The frame of the sign-in and sign-up pages: the warning strip and the gate, with none of the places a reader cannot open yet. */
export const EntryLayout = async (props: EntryLayoutProps): Promise<ReactElement> => {
    const t = await getTranslations("app.shell")
    return (
        <EntryShell warning={t("warning")}>
            <AccessGate />
            {props.content}
        </EntryShell>
    )
}
