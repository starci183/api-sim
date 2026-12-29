import type { ScenarioAt, ScenarioBook } from "@modules/domain/scenarios"
import { TELEGRAM_SCENARIO_WORDS } from "./messages/telegram-scenario.messages"
import type { TelegramPlace } from "./telegram-scenario.contracts"
import {
    isTelegramConnected,
    telegramAnswersPress,
    telegramBlocks,
    telegramPresses,
    telegramReplies,
    telegramSays,
    telegramStarts,
    telegramTakes,
} from "./telegram-scenario.policy"
import type { TelegramStore } from "./telegram.contracts"

const { takes, booking, buttons, block } = TELEGRAM_SCENARIO_WORDS

const BOOKING: ScenarioAt<TelegramPlace> = {
    id: "telegram-booking",
    vendor: "telegram",
    title: booking.title,
    summary: booking.summary,
    customer: "p-chi",
    steps: [
        telegramStarts(booking.starts),
        telegramTakes(booking.opened),
        telegramReplies(booking.greets, booking.hello),
        { wait: 2500 },
        telegramSays(booking.books, booking.request),
        telegramTakes(takes),
        telegramReplies(booking.asks, booking.howMany),
        { wait: 2000 },
        telegramSays(booking.answers, booking.two),
        telegramTakes(takes),
        telegramReplies(booking.confirms, booking.done),
    ],
}

const BUTTONS: ScenarioAt<TelegramPlace> = {
    id: "telegram-buttons",
    vendor: "telegram",
    title: buttons.title,
    summary: buttons.summary,
    customer: "p-an",
    steps: [
        telegramSays(buttons.asks, buttons.question),
        telegramTakes(takes),
        telegramReplies(buttons.offers, buttons.choose, [buttons.track, buttons.change]),
        { wait: 2500 },
        telegramPresses(buttons.presses),
        telegramTakes(buttons.pressed),
        telegramAnswersPress(buttons.answersPress, buttons.journey),
    ],
}

const BLOCK: ScenarioAt<TelegramPlace> = {
    id: "telegram-block",
    vendor: "telegram",
    title: block.title,
    summary: block.summary,
    customer: "p-dung",
    steps: [
        telegramStarts(block.starts),
        { wait: 2000 },
        telegramBlocks(block.blocks, true),
        telegramTakes(block.learnsBlock),
        { wait: 4000 },
        telegramBlocks(block.unblocks, false),
        telegramTakes(block.learnsBack),
        { wait: 1500 },
        telegramSays(block.writes, block.back),
        telegramTakes(takes),
        telegramReplies(block.replies, block.sale),
    ],
}

/** The stories at Telegram. */
export const TELEGRAM_SCENARIOS: ScenarioBook<TelegramStore> = {
    vendor: "telegram",
    scenarios: [BOOKING, BUTTONS, BLOCK],
    isConnected: isTelegramConnected,
}
