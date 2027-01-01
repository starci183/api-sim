"use client"

import { useFormatter, useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useArrivals, useGooglePlace } from "@/hooks/phone"
import { useShops, useSimulatedNow, useVendorAccount } from "@/hooks/sim"
import { staticsUrl } from "@/modules/config"
import { GooglePlacePhoneBase, type PlaceWords } from "./component"

/** How full the battery of the phone is, in percent. */
const BATTERY = 73

/** The fixed words of the app. */
const wordsOf = (t: ReturnType<typeof useTranslations<"phones.google">>): PlaceWords => ({
    back: t("back"),
    reviews: t("reviews"),
    write: t("write"),
    owner: t("owner"),
    edit: t("edit"),
    remove: t("remove"),
    empty: t("empty"),
    comment: t("comment"),
    publish: t("publish"),
    deleteTitle: t("deleteTitle"),
    keep: t("keep"),
    loading: t("loading"),
    starOptions: [1, 2, 3, 4, 5].map((count) => t("stars", { count: String(count) })),
})

/** The shop the simulator comes with: it, and the one a person starts with, show a drawn cover until one is chosen. */
const BUILT_IN_SHOP = "tiem-mau"

/** The shop's place on the map app, live: a review written here is one the app under test reads. */
export const GooglePlacePhone = (): ReactElement | null => {
    const t = useTranslations("phones.google")
    const format = useFormatter()
    const now = useSimulatedNow() ?? ""
    const place = useGooglePlace()
    const account = useVendorAccount("google")
    const { shop } = useShops()
    const { isNew } = useArrivals(
        shop?.id ?? "",
        place.reviews?.map((each) => each.id),
    )
    const isBuiltIn = shop?.id === BUILT_IN_SHOP || shop?.isSample === true
    const reviews = place.reviews ?? []
    const mean = reviews.reduce((sum, each) => sum + each.stars, 0) / Math.max(1, reviews.length)
    const ago = (at: string): string =>
        format.relativeTime(new Date(at), new Date(Math.max(Date.parse(now) || 0, Date.parse(at))))
    const meanText = format.number(mean, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
    const starsLabel = (count: string): string => t("stars", { count })
    if (place.isDown) return null
    return (
        <GooglePlacePhoneBase
            props={{
                screen: {
                    label: t("label"),
                    clock: place.clock,
                    battery: BATTERY,
                },
                stage: place.reviews === undefined ? "loading" : place.step,
                name: account.name,
                kind: account.kind,
                address: account.address,
                phone: account.phone,
                description: account.description,
                logo: account.logo,
                cover: account.cover ?? (isBuiltIn ? `${staticsUrl()}/preview/shop-cover.webp` : null),
                mean: reviews.length === 0 ? "" : meanText,
                meanStars: Math.round(mean),
                meanLabel: starsLabel(meanText),
                count: `(${format.number(reviews.length)})`,
                rows: reviews.map((review) => {
                    const name = review.isAnonymous ? t("anonymous") : review.displayName
                    const left = ago(review.updated)
                    return {
                        id: review.id,
                        isNew: isNew(review.id),
                        name,
                        initial: name.slice(0, 1).toUpperCase(),
                        stars: review.stars,
                        starsLabel: starsLabel(String(review.stars)),
                        ago: review.updated === review.created ? left : t("edited", { ago: left }),
                        comment: review.comment,
                        reply: review.reply?.comment ?? null,
                        replyAgo: review.reply === null ? "" : ago(review.reply.updated),
                        isMine: review.id === place.mine?.id,
                    }
                }),
                hasMine: place.mine !== undefined,
                isPlayed: place.isPlayed,
                stars: place.stars,
                comment: place.comment,
                isPending: place.isSending,
                words: wordsOf(t),
            }}
            on={{
                write: place.write,
                rate: place.rate,
                type: place.type,
                askToDelete: place.askToDelete,
                back: place.back,
                publish: place.publish,
                remove: place.remove,
            }}
        />
    )
}
