"use client"

import { Toaster } from "@starci/grammar/common"
import { viewerCacheKey, viewerSwrConfig, type ViewerId } from "@starci/next-data"
import { useTranslations } from "next-intl"
import { ThemeProvider } from "next-themes"
import type { ReactNode } from "react"
import { SWRConfig, useSWRConfig } from "swr"
import { useSession, useViewerId } from "@/hooks/auth"
import { useAuthSessionEffect, useShopScopeEffect } from "@/hooks/effects"
import { SwrSideEffects, useSubscribeSimActivitySwr } from "@/hooks/swr"
import { viewerCache } from "@/modules/viewer-cache"
import { ReduxProvider } from "@/redux"

/** What the app providers wrap: the routed tree. */
type AppProvidersProps = { readonly children: ReactNode }

/**
 * The SWR defaults of the app: the stream of changes says when a read is old, a key is retried twice, and no old data
 * stays across a key change.
 */
const SWR_DEFAULTS = {
    revalidateOnFocus: false,
    errorRetryCount: 2,
    dedupingInterval: 500,
    keepPreviousData: false,
} as const

/** The app-wide session effect: modules/auth's session kept in redux. Renders nothing. */
const AuthSessionEffect = (): null => {
    useAuthSessionEffect()
    return null
}

/** Keeps which shop this tab looks at. Renders nothing. */
const ShopScopeEffect = (): null => {
    useShopScopeEffect(useSession().status === "signed-in")
    return null
}

/** Follows what changes in the simulator for a signed-in reader, whatever page is open. Renders nothing. */
const SimActivityEffect = (): null => {
    useSubscribeSimActivitySwr(useSession().status === "signed-in")
    return null
}

/** Points the writes of viewerCache at the SWR cache around it. Renders nothing. */
const ViewerCacheBinding = (): null => {
    viewerCache.bind(useSWRConfig().mutate)
    return null
}

/**
 * Each viewer gets their own SWR cache (contexts/code/fe/boundaries/providers.yaml): a change of person remounts the config on a fresh Map, and
 * `viewerSwrConfig` lists pollingRestart so a read whose refreshInterval stopped at 0 polls again for newer data.
 */
const renderViewerScope = (viewerId: ViewerId, children: ReactNode): ReactNode => (
    <SWRConfig key={viewerCacheKey(viewerId)} value={viewerSwrConfig(SWR_DEFAULTS)}>
        <ViewerCacheBinding />
        <SwrSideEffects />
        <ShopScopeEffect />
        <SimActivityEffect />
        {children}
    </SWRConfig>
)

/** The SWR config of the viewer on screen around the routed tree. */
const ViewerSwrScope = (props: AppProvidersProps): ReactNode => renderViewerScope(useViewerId(), props.children)

/** The Grammar's toast region with the app's words; it renders into the Grammar root around the providers. */
const renderToaster = (t: ReturnType<typeof useTranslations<"app.toast">>): ReactNode => (
    <Toaster label={t("region")} dismissLabel={t("dismiss")} moreLabel={(count) => t("more", { count })} />
)

/** The one toast region of the app, which modules/toast writes to: every page has it, a sign-in or a public page too. */
const AppToaster = (): ReactNode => renderToaster(useTranslations("app.toast"))

/**
 * The one client provider stack the locale layout mounts, outer to inner: the theme (light and dark through the `.light` /
 * `.dark` class the grammar and the brand layer read, the system theme by default), the redux store, the session effect, the
 * SWR config keyed by the viewer, the app-wide effects and the toast region. Each part is
 * composed here, in its one owner.
 */
export const AppProviders = (props: AppProvidersProps) => (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
        <ReduxProvider>
            <AuthSessionEffect />
            <ViewerSwrScope>{props.children}</ViewerSwrScope>
            <AppToaster />
        </ReduxProvider>
    </ThemeProvider>
)
