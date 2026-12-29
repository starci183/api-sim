import { Button, Cluster, Footer, SiteHeader, Text } from "@starci/grammar/common"
import { getLocale, getTranslations } from "next-intl/server"
import type { ReactElement, ReactNode } from "react"
import { SiteBrand } from "@/components/composites/SiteBrand"
import { PublicShell } from "@/components/frames/PublicShell"
import { docsHref, REPOSITORY_URL } from "@/modules/config"
import { APP_ROUTES } from "@/modules/routes"

type PublicLayoutProps = { readonly content: ReactNode }

/** The frame of the public page: the warning strip, a small header, the routed page and a slim footer; no bar and no gate of the tool. */
export const PublicLayout = async (props: PublicLayoutProps): Promise<ReactElement> => {
    const t = await getTranslations("app.landing")
    const shell = await getTranslations("app.shell")
    return (
        <PublicShell
            warning={shell("warning")}
            mainLabel={t("brand")}
            header={
                <SiteHeader
                    label={t("header.label")}
                    navigationLabel={t("header.navigation")}
                    brand={<SiteBrand name={t("brand")} />}
                    entries={[
                        { id: "docs", label: t("header.docs"), href: docsHref(await getLocale()) },
                        { id: "github", label: t("header.github"), href: REPOSITORY_URL },
                    ]}
                    tools={
                        <Button variant="border" href={APP_ROUTES.signin}>
                            {t("header.signIn")}
                        </Button>
                    }
                    phoneMenu={{
                        openLabel: t("header.openMenu"),
                        closeLabel: t("header.closeMenu"),
                        title: t("header.menu"),
                        backLabel: t("header.back"),
                    }}
                />
            }
        >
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
