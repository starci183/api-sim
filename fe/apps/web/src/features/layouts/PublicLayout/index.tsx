import { Cluster, Footer, Text } from "@starci/grammar/common"
import { getTranslations } from "next-intl/server"
import type { ReactElement, ReactNode } from "react"
import { PublicHeader } from "@/components/blocks/PublicHeader"
import { PublicShell } from "@/components/frames/PublicShell"

type PublicLayoutProps = {
    readonly content: ReactNode
    /** The page shows the phones of the vendors: the bar of the tool is as wide as the window. */
    readonly isPreview?: boolean
}

/** The frame of a page without an account: a small header, the routed page and a slim footer; no bar and no gate of the tool. */
export const PublicLayout = async (props: PublicLayoutProps): Promise<ReactElement> => {
    const t = await getTranslations("app.landing")
    return (
        <PublicShell mainLabel={t("brand")} header={<PublicHeader isWide={props.isPreview === true} />}>
            {props.content}
            <Footer
                label={t("footer.label")}
                legal={
                    <Cluster gap="row" justify="between">
                        <Text role="caption" tone="muted">
                            {t("footer.notice")}
                        </Text>
                        <Text role="caption" tone="muted">
                            {t("footer.license")}
                        </Text>
                    </Cluster>
                }
            />
        </PublicShell>
    )
}
