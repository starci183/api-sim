import { Cluster, Footer, SiteHeader, Text, WorkspaceShell } from "@starci/grammar/common"
import { getLocale, getTranslations } from "next-intl/server"
import type { ReactElement, ReactNode } from "react"
import { docsHref, REPOSITORY_URL } from "@/modules/config"

type PublicLayoutProps = { readonly content: ReactNode }

/** The frame of the public page: a small header, the routed page and a slim footer, at least one screen tall; no bar and no gate of the tool. */
export const PublicLayout = async (props: PublicLayoutProps): Promise<ReactElement> => {
    const t = await getTranslations("app.landing")
    return (
        <WorkspaceShell
            viewport="flow"
            primaryLabel={t("brand")}
            headerLandmark="slot"
            header={
                <SiteHeader
                    label={t("header.label")}
                    navigationLabel={t("header.navigation")}
                    brand={<Text isStrong>{t("brand")}</Text>}
                    entries={[
                        { id: "docs", label: t("header.docs"), href: docsHref(await getLocale()) },
                        { id: "github", label: t("header.github"), href: REPOSITORY_URL },
                    ]}
                    phoneMenu={{
                        openLabel: t("header.openMenu"),
                        closeLabel: t("header.closeMenu"),
                        title: t("header.menu"),
                        backLabel: t("header.back"),
                    }}
                />
            }
            primary={
                <>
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
                </>
            }
        />
    )
}
