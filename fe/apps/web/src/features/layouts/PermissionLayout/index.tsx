import { getTranslations } from "next-intl/server"
import type { ReactElement, ReactNode } from "react"
import { AccessGate } from "@/components/blocks/AccessGate"
import { SiteBrand } from "@/components/composites/SiteBrand"
import { EntryShell } from "@/components/frames/EntryShell"

type PermissionLayoutProps = { readonly content: ReactNode }

/** The frame of a vendor's permission screens: the gate, the screen and the name of the tool under it. The card says that the request is simulated. The person came from the app under test, so nothing leads into the tool. */
export const PermissionLayout = async (props: PermissionLayoutProps): Promise<ReactElement> => {
    const t = await getTranslations("app.shell")
    return (
        <EntryShell label={t("brand")} footer={<SiteBrand name={t("brand")} />}>
            <AccessGate />
            {props.content}
        </EntryShell>
    )
}
