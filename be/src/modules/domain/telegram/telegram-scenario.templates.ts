import { perTrade, type ScenarioAt, type ScenarioBook } from "@modules/domain/scenarios"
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

const { booking, buttons, block } = TELEGRAM_SCENARIO_WORDS

const BOOKING: ScenarioAt<TelegramPlace> = {
    id: "telegram-booking",
    vendor: "telegram",
    title: booking.title,
    summary: booking.summary,
    customer: "p-chi",
    steps: [
        telegramStarts(booking.starts),
        telegramTakes(booking.opened),
        telegramReplies(booking.greets, perTrade(booking.hello.goods, booking.hello.hotel, booking.hello.dealer)),
        { wait: 2500 },
        telegramSays(booking.books, perTrade(booking.request.goods, booking.request.hotel, booking.request.dealer)),
        telegramTakes(TELEGRAM_SCENARIO_WORDS.takes),
        telegramReplies(booking.asks, perTrade(booking.howMany.goods, booking.howMany.hotel, booking.howMany.dealer)),
        { wait: 2000 },
        telegramSays(booking.answers, booking.two),
        telegramTakes(TELEGRAM_SCENARIO_WORDS.takes),
        telegramReplies(booking.confirms, perTrade(booking.done.goods, booking.done.hotel, booking.done.dealer)),
    ],
}

const BUTTONS: ScenarioAt<TelegramPlace> = {
    id: "telegram-buttons",
    vendor: "telegram",
    title: buttons.title,
    summary: buttons.summary,
    customer: "p-an",
    steps: [
        telegramSays(buttons.asks, perTrade(buttons.question.goods, buttons.question.hotel, buttons.question.dealer)),
        telegramTakes(TELEGRAM_SCENARIO_WORDS.takes),
        telegramReplies(buttons.offers, perTrade(buttons.choose.goods, buttons.choose.hotel, buttons.choose.dealer), [
            perTrade(buttons.track.goods, buttons.track.hotel, buttons.track.dealer),
            perTrade(buttons.change.goods, buttons.change.hotel, buttons.change.dealer),
        ]),
        { wait: 2500 },
        telegramPresses(buttons.presses),
        telegramTakes(buttons.pressed),
        telegramAnswersPress(
            buttons.answersPress,
            perTrade(buttons.journey.goods, buttons.journey.hotel, buttons.journey.dealer),
        ),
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
        telegramSays(block.writes, perTrade(block.back.goods, block.back.hotel, block.back.dealer)),
        telegramTakes(TELEGRAM_SCENARIO_WORDS.takes),
        telegramReplies(block.replies, perTrade(block.sale.goods, block.sale.hotel, block.sale.dealer)),
    ],
}

/** The stories at Telegram. */
export const TELEGRAM_SCENARIOS: ScenarioBook<TelegramStore> = {
    vendor: "telegram",
    scenarios: [BOOKING, BUTTONS, BLOCK],
    isConnected: isTelegramConnected,
}
