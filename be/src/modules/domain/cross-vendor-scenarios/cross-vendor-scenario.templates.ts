import { googleReplies, googleReviews, type GooglePlace } from "@modules/domain/google"
import { metaComments, metaReplies, metaSays, metaTakes, type MetaPlace } from "@modules/domain/meta"
import type { ScenarioAcross, ScenarioBook } from "@modules/domain/scenarios"
import { sepayTakes, type SepayPlace } from "@modules/domain/sepay"
import { zaloReplies, zaloSays, zaloTakes, type ZaloPlace } from "@modules/domain/zalo"
import { CROSS_VENDOR_SCENARIO_WORDS } from "./messages/cross-vendor-scenario.messages"
import { paysAsTold } from "./cross-vendor-scenario.policy"

type Place = GooglePlace | MetaPlace | SepayPlace | ZaloPlace

const { zalo, meta, takes, pays, learnsPaid, confirms, praises, reads } = CROSS_VENDOR_SCENARIO_WORDS

const ZALO_TO_GOOGLE: ScenarioAcross<Place> = {
    id: "across-zalo-order",
    vendor: "across",
    title: zalo.title,
    summary: zalo.summary,
    customer: "p-em",
    steps: [
        { ...zaloSays(zalo.asks, zalo.question), at: "zalo" },
        { ...zaloTakes(takes), at: "zalo" },
        { ...zaloReplies(zalo.quotes, zalo.price), at: "zalo" },
        { wait: 2500, at: "zalo" },
        { ...zaloSays(zalo.orders, zalo.order), at: "zalo" },
        { ...zaloTakes(takes), at: "zalo" },
        { ...zaloReplies(zalo.details, zalo.transfer), at: "zalo" },
        { wait: 3500, at: "zalo" },
        paysAsTold(pays, { amount: 350_000, content: "DH1046" }),
        { ...sepayTakes(learnsPaid), at: "sepay" },
        { ...zaloReplies(confirms, zalo.paid), at: "zalo" },
        { wait: 3500, at: "zalo" },
        { wait: 1500, at: "google" },
        { ...googleReviews(praises, 5, zalo.praise), at: "google" },
        { ...googleReplies(reads, zalo.thanks), at: "google" },
    ],
}

const META_TO_GOOGLE: ScenarioAcross<Place> = {
    id: "across-facebook-order",
    vendor: "across",
    title: meta.title,
    summary: meta.summary,
    customer: "p-dung",
    steps: [
        { wait: 1500, at: "meta" },
        { ...metaComments(meta.comments, meta.question), at: "meta" },
        { ...metaTakes(meta.learnsComment), at: "meta" },
        { ...metaReplies(meta.writes, "messenger", meta.price), at: "meta" },
        { wait: 2500, at: "meta" },
        { ...metaSays(meta.orders, "messenger", meta.order), at: "meta" },
        { ...metaTakes(takes), at: "meta" },
        { ...metaReplies(meta.details, "messenger", meta.transfer), at: "meta" },
        { wait: 3500, at: "meta" },
        paysAsTold(pays, { amount: 480_000, content: "DH1047" }),
        { ...sepayTakes(learnsPaid), at: "sepay" },
        { ...metaReplies(confirms, "messenger", meta.paid), at: "meta" },
        { wait: 3500, at: "meta" },
        { wait: 1500, at: "google" },
        { ...googleReviews(praises, 5, meta.praise), at: "google" },
        { ...googleReplies(reads, meta.thanks), at: "google" },
    ],
}

/** The stories over several vendors; each step plays at its own vendor, for the same shop. */
export const CROSS_VENDOR_SCENARIOS: ScenarioBook = { vendor: "across", scenarios: [ZALO_TO_GOOGLE, META_TO_GOOGLE] }
