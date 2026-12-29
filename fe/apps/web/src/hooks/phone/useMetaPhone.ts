"use client"

import { useTranslations } from "next-intl"
import { useSession } from "@/hooks/auth"
import { useCurrentProfile, useProfiles, useSimulationWrite, useWebhookReplay } from "@/hooks/sim"
import { useGetSimClockSwr, useGetSimMetaPhoneSwr, useGetSimShopsSwr, usePostSimActionSwr } from "@/hooks/swr"
import type {
    MetaPhoneState,
    SimulationActionBody,
    SimulationDelivery,
    SimulationProfile,
    SimulationShop,
} from "@/modules/types"

/** What a phone of Meta reads and does at one shop. */
export interface MetaPhoneRead {
    /** A guest may read nothing: the phone shows its sample. */
    readonly isLive: boolean
    readonly shop: SimulationShop | undefined
    /** The person whose phone this is: the one the reader plays, or the first. */
    readonly profile: SimulationProfile | undefined
    readonly profiles: ReadonlyArray<SimulationProfile> | undefined
    readonly state: MetaPhoneState | undefined
    readonly deliveries: ReadonlyArray<SimulationDelivery> | undefined
    /** The simulated moment. */
    readonly now: string | undefined
    /** Does one thing at Meta for this shop; what did not work is told outside the phone. */
    readonly act: (action: string, body: SimulationActionBody) => Promise<void>
    readonly replay: (id: string) => void
    readonly isPending: boolean
}

/** The state of one shop's Page, Instagram and threads, read every second; `shopId` is the first shop when left out. */
export const useMetaPhone = (shopId?: string): MetaPhoneRead => {
    const t = useTranslations("phones.meta")
    const isLive = useSession().status === "signed-in"
    const shops = useGetSimShopsSwr(isLive)
    const shop = shops.data?.find((each) => each.id === shopId) ?? (shopId === undefined ? shops.data?.[0] : undefined)
    const view = useGetSimMetaPhoneSwr(shop?.id)
    const clock = useGetSimClockSwr()
    const post = usePostSimActionSwr()
    const write = useSimulationWrite()
    const { profiles } = useProfiles()
    const current = useCurrentProfile()
    const { replay, isReplaying } = useWebhookReplay(() => view.mutate())
    return {
        isLive,
        shop,
        profile: current.profile ?? profiles?.[0],
        profiles,
        state: view.data?.state,
        deliveries: view.data?.deliveries,
        now: clock.data?.now,
        act: async (action, body) => {
            if (shop === undefined) return
            const path = `/meta/${action}?shop=${encodeURIComponent(shop.id)}`
            await write({ run: () => post.trigger({ path, body }), failed: t("failed") })
            await view.mutate()
        },
        replay: (id) => replay(id, "meta"),
        isPending: post.isMutating || isReplaying,
    }
}
