import { getTranslations } from "next-intl/server"
import type { ReactElement, ReactNode } from "react"
import { PublicHeader } from "@/components/blocks/PublicHeader"
import { ReaderFrame } from "@/components/blocks/ReaderFrame"
import { SiteBar } from "@/components/blocks/SiteBar"
import { SiteBottomBar } from "@/components/blocks/SiteBottomBar"
import { SiteNavigation } from "@/components/blocks/SiteNavigation"
import { BareShell } from "@/components/frames/BareShell"
import { SiteShell } from "@/components/frames/SiteShell"
import { StatePane } from "@/components/frames/StatePane"
import { SiteMoreDrawer } from "@/features/overlays/SiteMoreDrawer"
import { SiteVendorsDrawer } from "@/features/overlays/SiteVendorsDrawer"

type MissingLayoutProps = { readonly content: ReactNode }

/** The frame of an address the tool does not have: the tool's own for a reader with a session, the public header for a guest; no gate sends anybody away. */
export const MissingLayout = async (props: MissingLayoutProps): Promise<ReactElement> => {
    const t = await getTranslations("app.shell")
    return (
        <ReaderFrame
            guest={
                <BareShell mainLabel={t("brand")} header={<PublicHeader isWide={false} />}>
                    {props.content}
                </BareShell>
            }
            member={
                <SiteShell
                    mainLabel={t("brand")}
                    navigationLabel={t("places")}
                    bar={<SiteBar />}
                    navigation={<SiteNavigation />}
                    bottomBar={<SiteBottomBar />}
                >
                    <StatePane label={t("brand")}>{props.content}</StatePane>
                    <SiteVendorsDrawer />
                    <SiteMoreDrawer />
                </SiteShell>
            }
        />
    )
}
