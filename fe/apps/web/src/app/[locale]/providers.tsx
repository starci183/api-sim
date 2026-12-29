"use client"

import { I18nProvider } from "@heroui/react"
import { StaticsProvider } from "@starci/grammar/common"
import { NextIntlClientProvider } from "next-intl"
import type { ReactNode } from "react"
import { AppProviders } from "@/components/providers/AppProviders"
import { RoutedRoot } from "@/components/providers/RoutedRoot"
import { staticsUrl } from "@/modules/config"

/** What the provider stack takes from the locale layout. */
type ProvidersProps = {
    readonly locale: string
    readonly messages: Record<string, unknown>
    readonly timeZone: string
    readonly children: ReactNode
}

/** The copy and React Aria contexts and the Grammar root above every route, around the app's client providers (components/providers). */
export const Providers = (props: ProvidersProps) => (
    <NextIntlClientProvider locale={props.locale} messages={props.messages} timeZone={props.timeZone}>
        <I18nProvider locale={props.locale}>
            <RoutedRoot>
                <StaticsProvider baseUrl={staticsUrl()}>
                    <AppProviders>{props.children}</AppProviders>
                </StaticsProvider>
            </RoutedRoot>
        </I18nProvider>
    </NextIntlClientProvider>
)
