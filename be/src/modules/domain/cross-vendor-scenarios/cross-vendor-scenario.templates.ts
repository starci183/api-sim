import { bookingAcknowledges, bookingBooks, type BookingPlace } from "@modules/domain/booking"
import { dynamicsAppOpensLead, type DynamicsPlace } from "@modules/domain/dynamics365"
import { googleReplies, googleReviews, type GooglePlace } from "@modules/domain/google"
import { metaComments, metaReplies, metaSays, metaTakes, type MetaPlace } from "@modules/domain/meta"
import type { ScenarioAcross, ScenarioBook } from "@modules/domain/scenarios"
import { misaAppSends, misaBooks, misaCallsBack, type MisaPlace } from "@modules/domain/misa"
import type { SepayPlace } from "@modules/domain/sepay"
import { zaloReplies, type ZaloPlace } from "@modules/domain/zalo"
import { CROSS_VENDOR_SCENARIO_WORDS } from "./messages/cross-vendor-scenario.messages"
import { paidTransfer, zaloTurn } from "./cross-vendor-business.policy"

type Place = BookingPlace | DynamicsPlace | GooglePlace | MetaPlace | MisaPlace | SepayPlace | ZaloPlace

const { zalo, meta, hotel, car } = CROSS_VENDOR_SCENARIO_WORDS

const ZALO_TO_GOOGLE: ScenarioAcross<Place> = {
    id: "across-zalo-order",
    vendor: "across",
    title: zalo.title,
    summary: zalo.summary,
    customer: "p-em",
    steps: [
        ...zaloTurn({ title: zalo.asks, words: zalo.question }, { title: zalo.quotes, words: zalo.price }),
        { wait: 2500, at: "zalo" },
        ...zaloTurn({ title: zalo.orders, words: zalo.order }, { title: zalo.details, words: zalo.transfer }),
        ...paidTransfer("zalo", { amount: 350_000, content: "DH1046" }),
        { ...zaloReplies(CROSS_VENDOR_SCENARIO_WORDS.confirms, zalo.paid), at: "zalo" },
        { wait: 3500, at: "zalo" },
        { wait: 1500, at: "google" },
        { ...googleReviews(CROSS_VENDOR_SCENARIO_WORDS.praises, 5, zalo.praise), at: "google" },
        { ...googleReplies(CROSS_VENDOR_SCENARIO_WORDS.reads, zalo.thanks), at: "google" },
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
        { ...metaTakes(CROSS_VENDOR_SCENARIO_WORDS.takes), at: "meta" },
        { ...metaReplies(meta.details, "messenger", meta.transfer), at: "meta" },
        ...paidTransfer("meta", { amount: 480_000, content: "DH1047" }),
        { ...metaReplies(CROSS_VENDOR_SCENARIO_WORDS.confirms, "messenger", meta.paid), at: "meta" },
        { wait: 3500, at: "meta" },
        { wait: 1500, at: "google" },
        { ...googleReviews(CROSS_VENDOR_SCENARIO_WORDS.praises, 5, meta.praise), at: "google" },
        { ...googleReplies(CROSS_VENDOR_SCENARIO_WORDS.reads, meta.thanks), at: "google" },
    ],
}

const HOTEL_STAY: ScenarioAcross<Place> = {
    id: "across-hotel-stay",
    vendor: "across",
    title: hotel.title,
    summary: hotel.summary,
    customer: "p-chi",
    steps: [
        { ...bookingBooks(hotel.books), at: "booking" },
        { ...bookingAcknowledges(hotel.takesBooking), at: "booking" },
        { wait: 2500, at: "booking" },
        ...zaloTurn({ title: hotel.asks, words: hotel.question }, { title: hotel.answers, words: hotel.answer }),
        { wait: 2500, at: "zalo" },
        ...zaloTurn({ title: hotel.agrees, words: hotel.agreed }, { title: hotel.details, words: hotel.transfer }),
        ...paidTransfer("zalo", { amount: 500_000, content: "DC2051" }),
        { ...zaloReplies(CROSS_VENDOR_SCENARIO_WORDS.confirms, hotel.paid), at: "zalo" },
        { wait: 2500, at: "zalo" },
        { ...misaAppSends(hotel.voucher), at: "misa" },
        { ...misaCallsBack(hotel.callback), at: "misa" },
        { wait: 3000, at: "misa" },
        { ...misaBooks(hotel.books_voucher), at: "misa" },
    ],
}

const CAR_DEPOSIT: ScenarioAcross<Place> = {
    id: "across-car-deposit",
    vendor: "across",
    title: car.title,
    summary: car.summary,
    customer: "p-binh",
    steps: [
        { wait: 1500, at: "meta" },
        { ...metaComments(car.comments, car.question), at: "meta" },
        { ...metaTakes(car.learnsComment), at: "meta" },
        { ...metaReplies(car.writes, "messenger", car.price), at: "meta" },
        { wait: 2500, at: "meta" },
        { ...metaSays(car.orders, "messenger", car.order), at: "meta" },
        { ...metaTakes(CROSS_VENDOR_SCENARIO_WORDS.takes), at: "meta" },
        { ...dynamicsAppOpensLead(car.lead), at: "dynamics365" },
        { ...metaReplies(car.details, "messenger", car.transfer), at: "meta" },
        ...paidTransfer("meta", { amount: 10_000_000, content: "XE3072" }),
        { ...metaReplies(CROSS_VENDOR_SCENARIO_WORDS.confirms, "messenger", car.paid), at: "meta" },
    ],
}

/** The stories over several vendors; each step plays at its own vendor, for the same shop. */
export const CROSS_VENDOR_SCENARIOS: ScenarioBook = {
    vendor: "across",
    scenarios: [ZALO_TO_GOOGLE, META_TO_GOOGLE, HOTEL_STAY, CAR_DEPOSIT],
}
