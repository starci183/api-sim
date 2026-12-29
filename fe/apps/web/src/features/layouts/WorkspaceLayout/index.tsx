import { getTranslations } from "next-intl/server"
import type { ReactElement, ReactNode } from "react"
import { AccessGate } from "@/components/blocks/AccessGate"
import { SiteBar } from "@/components/blocks/SiteBar"
import { SiteShell } from "@/components/frames/SiteShell"

type WorkspaceLayoutProps = { readonly content: ReactNode }

/** The frame of the tool's pages: the warning strip and the bar around the gate and the routed body. */
export const WorkspaceLayout = async (props: WorkspaceLayoutProps): Promise<ReactElement> => {
    const t = await getTranslations("app.shell")
    return (
        <SiteShell warning={t("warning")} mainLabel={t("brand")} bar={<SiteBar />}>
            <AccessGate />
            {props.content}
        </SiteShell>
    )
}
