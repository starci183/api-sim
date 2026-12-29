import { getTranslations } from "next-intl/server"
import type { ReactElement, ReactNode } from "react"
import { AccessGate } from "@/components/blocks/AccessGate"
import { BareShell } from "@/components/frames/BareShell"

type PermissionLayoutProps = { readonly content: ReactNode }

/** The frame of a vendor's permission screens: the warning strip and the gate. The person came from the app under test, so nothing leads into the tool. */
export const PermissionLayout = async (props: PermissionLayoutProps): Promise<ReactElement> => {
    const t = await getTranslations("app.shell")
    return (
        <BareShell warning={t("warning")} mainLabel={t("brand")}>
            <AccessGate />
            {props.content}
        </BareShell>
    )
}
