"use client"

import { useLocale, useTranslations } from "next-intl"
import { useState, type ReactElement } from "react"
import { useLanguage } from "@/hooks/i18n"
import { useAccount, usePlaceName, useShopSwitch } from "@/hooks/sim"
import { useLiveLinkStore } from "@/hooks/zustand/live-link"
import { useSiteSheetStore } from "@/hooks/zustand/site-sheet"
import { docsHref, personToneOf } from "@/modules/config"
import { APP_ROUTES, isPreviewRoute, navigation } from "@/modules/routes"
import { SiteBarBase, type ShopBar } from "./component"

/** The bar of every page of the tool. */
export const SiteBar = (): ReactElement => {
    const t = useTranslations("app.shell")
    const names = useTranslations("app.shell.languages")
    const language = useLanguage()
    const { isSignedIn, email, played, signOut } = useAccount()
    const open = useSiteSheetStore((state) => state.open)
    const [isAccountOpen, setIsAccountOpen] = useState(false)
    const shops = useShopSwitch()
    const [shopBar, setShopBar] = useState<ShopBar>("wide")
    const isLost = useLiveLinkStore((link) => link.isLost)
    const isPreview = isPreviewRoute(navigation.usePathname())
    return (
        <SiteBarBase
            props={{
                brand: t("brand"),
                homeHref: APP_ROUTES.overview,
                warning: isPreview ? "" : t("warning"),
                lost: isLost ? t("lost") : "",
                place: usePlaceName(),
                shop: shops.current,
                shops: shops.shops,
                shopWords: shops.words,
                isOnlyShop: shops.isOnly,
                shopMenuIn: shops.isOpen ? shopBar : null,
                isSignedIn,
                isAccountOpen,
                accountMenu: t("accountMenu"),
                role: played?.role ?? "",
                name: played?.name ?? t("noPerson"),
                // the owner of a Page has no email: what they are stands there
                detail: played?.email === "" ? played.role : (played?.email ?? ""),
                tone: played?.tone ?? personToneOf(undefined),
                picture: played?.picture ?? null,
                account: {
                    playingLabel: t("playingFake"),
                    switchPerson: t("switchPerson"),
                    switchHref: APP_ROUTES.profiles,
                    docs: t("docs"),
                    docsHref: docsHref(useLocale()),
                    languageLabel: t("language"),
                    languages: [
                        { id: "vi", label: names("vi") },
                        { id: "en", label: names("en") },
                    ],
                    language: language.current,
                    accountLabel: t("yourAccountLong"),
                    account: email,
                    signOut: t("signOut"),
                },
            }}
            on={{
                setAccountOpen: setIsAccountOpen,
                setShopMenuIn: (bar) => {
                    setShopBar(bar ?? shopBar)
                    shops.open(bar !== null)
                },
                chooseShop: shops.choose,
                shopCommand: shops.command,
                changeLanguage: language.change,
                signOut,
                openMore: () => open("more"),
            }}
        />
    )
}
