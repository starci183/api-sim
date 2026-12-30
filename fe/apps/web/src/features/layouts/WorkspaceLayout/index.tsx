import { getTranslations } from "next-intl/server"
import type { ReactElement, ReactNode } from "react"
import { AccessGate } from "@/components/blocks/AccessGate"
import { ShopGate } from "@/components/blocks/ShopGate"
import { SiteBar } from "@/components/blocks/SiteBar"
import { SiteBottomBar } from "@/components/blocks/SiteBottomBar"
import { SiteNavigation } from "@/components/blocks/SiteNavigation"
import { SiteShell } from "@/components/frames/SiteShell"
import { SiteMoreDrawer } from "@/features/overlays/SiteMoreDrawer"
import { ShopLoadDialog } from "@/features/overlays/ShopLoadDialog"
import { ShopNameDialog } from "@/features/overlays/ShopNameDialog"
import { ShopRemoveDialog } from "@/features/overlays/ShopRemoveDialog"
import { ShopSaveDialog } from "@/features/overlays/ShopSaveDialog"
import { SiteVendorsDrawer } from "@/features/overlays/SiteVendorsDrawer"

type WorkspaceLayoutProps = { readonly content: ReactNode }

/** The frame of the tool's pages: the bars and the sheets of the phone around the gate and the routed body. */
export const WorkspaceLayout = async (props: WorkspaceLayoutProps): Promise<ReactElement> => {
    const t = await getTranslations("app.shell")
    return (
        <SiteShell
            mainLabel={t("brand")}
            navigationLabel={t("places")}
            bar={<SiteBar />}
            navigation={<SiteNavigation />}
            bottomBar={<SiteBottomBar />}
        >
            <AccessGate />
            <ShopGate />
            {props.content}
            <SiteVendorsDrawer />
            <SiteMoreDrawer />
            <ShopNameDialog />
            <ShopRemoveDialog />
            <ShopLoadDialog />
            <ShopSaveDialog />
        </SiteShell>
    )
}
