import { getTranslations } from "next-intl/server"
import type { ReactElement, ReactNode } from "react"
import { AccessGate } from "@/components/blocks/AccessGate"
import { SiteBar } from "@/components/blocks/SiteBar"
import { SiteBottomBar } from "@/components/blocks/SiteBottomBar"
import { SiteNavigation } from "@/components/blocks/SiteNavigation"
import { SiteShell } from "@/components/frames/SiteShell"
import { SiteMoreDrawer } from "@/features/overlays/SiteMoreDrawer"
import { SiteVendorsDrawer } from "@/features/overlays/SiteVendorsDrawer"

type WorkspaceLayoutProps = { readonly content: ReactNode }

/** The frame of the tool's pages: the strip, the bars and the sheets of the phone around the gate and the routed body. */
export const WorkspaceLayout = async (props: WorkspaceLayoutProps): Promise<ReactElement> => {
    const t = await getTranslations("app.shell")
    return (
        <SiteShell
            warning={t("warning")}
            mainLabel={t("brand")}
            navigationLabel={t("places")}
            bar={<SiteBar />}
            navigation={<SiteNavigation />}
            bottomBar={<SiteBottomBar />}
        >
            <AccessGate />
            {props.content}
            <SiteVendorsDrawer />
            <SiteMoreDrawer />
        </SiteShell>
    )
}
