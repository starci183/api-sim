import { perTrade, type ScenarioAt, type ScenarioBook } from "@modules/domain/scenarios"
import type { ZaloPlace } from "./zalo-scenario.contracts"
import { ZALO_SCENARIO_WORDS } from "./messages/zalo-scenario.messages"
import { zaloFollows, zaloReplies, zaloSays, zaloSendsPicture, zaloTakes } from "./zalo-scenario.policy"

const { order, photo, follow, afterHours } = ZALO_SCENARIO_WORDS

const ORDER: ScenarioAt<ZaloPlace> = {
    id: "zalo-order",
    vendor: "zalo",
    title: order.title,
    summary: order.summary,
    customer: "p-an",
    steps: [
        zaloSays(order.asks, order.question),
        zaloTakes(ZALO_SCENARIO_WORDS.takes),
        zaloReplies(ZALO_SCENARIO_WORDS.replies, order.offer),
        { wait: 2500 },
        zaloSays(order.orders, order.one),
        zaloTakes(ZALO_SCENARIO_WORDS.takes),
        zaloReplies(order.details, order.order),
        { wait: 2500 },
        zaloSays(order.promises, order.promise),
        zaloTakes(ZALO_SCENARIO_WORDS.takes),
    ],
}

const PHOTO: ScenarioAt<ZaloPlace> = {
    id: "zalo-photo",
    vendor: "zalo",
    title: photo.title,
    summary: photo.summary,
    customer: "p-chi",
    steps: [
        zaloSays(photo.looks, photo.request),
        zaloTakes(ZALO_SCENARIO_WORDS.takes),
        { wait: 1500 },
        zaloSendsPicture(photo.sends),
        zaloTakes(photo.arrives),
        zaloReplies(ZALO_SCENARIO_WORDS.replies, photo.askSize),
        { wait: 3000 },
        zaloSays(photo.measures, photo.size),
        zaloTakes(ZALO_SCENARIO_WORDS.takes),
        zaloReplies(photo.suggests, photo.suggestion),
    ],
}

const FOLLOW: ScenarioAt<ZaloPlace> = {
    id: "zalo-follow",
    vendor: "zalo",
    title: follow.title,
    summary: follow.summary,
    customer: "p-binh",
    steps: [
        zaloFollows(follow.before, false),
        { wait: 1500 },
        zaloFollows(follow.follows, true),
        zaloTakes(follow.learns),
        zaloReplies(follow.greets, perTrade(follow.greeting.goods, follow.greeting.hotel, follow.greeting.dealer)),
        { wait: 2500 },
        zaloSays(follow.asks, perTrade(follow.question.goods, follow.question.hotel, follow.question.dealer)),
        zaloTakes(ZALO_SCENARIO_WORDS.takes),
        zaloReplies(ZALO_SCENARIO_WORDS.replies, perTrade(follow.news.goods, follow.news.hotel, follow.news.dealer)),
    ],
}

const AFTER_HOURS: ScenarioAt<ZaloPlace> = {
    id: "zalo-after-hours",
    vendor: "zalo",
    title: afterHours.title,
    summary: afterHours.summary,
    customer: "p-dung",
    steps: [
        zaloSays(
            afterHours.writes,
            perTrade(afterHours.message.goods, afterHours.message.hotel, afterHours.message.dealer),
        ),
        zaloTakes(ZALO_SCENARIO_WORDS.takes),
        zaloReplies(
            afterHours.closes,
            perTrade(afterHours.closed.goods, afterHours.closed.hotel, afterHours.closed.dealer),
        ),
        { wait: 3000 },
        zaloSays(afterHours.leaves, perTrade(afterHours.code.goods, afterHours.code.hotel, afterHours.code.dealer)),
        zaloTakes(ZALO_SCENARIO_WORDS.takes),
    ],
}

/** The stories at Zalo. */
export const ZALO_SCENARIOS: ScenarioBook = {
    vendor: "zalo",
    scenarios: [ORDER, PHOTO, FOLLOW, AFTER_HOURS],
}
