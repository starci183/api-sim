import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { TELEGRAM_ACTIONS } from "./telegram-action.policy"
import { telegramNotFound, telegramServerError, telegramUnauthorized } from "./telegram-answer.policy"
import { tokensIn } from "./telegram-identity.policy"
import { TELEGRAM_ROUTES } from "./telegram-route.policy"
import { telegramSeed } from "./telegram-seed.policy"
import { telegramKeep, telegramOwns, telegramTell } from "./telegram-shop.policy"
import { TELEGRAM_WEBHOOK, telegramHeard } from "./telegram-webhook.policy"
import type { TelegramStore } from "./telegram.contracts"
import { TELEGRAM_BOT_ID, TELEGRAM_HOST } from "./telegram.templates"

/** Telegram: the Bot API with long polling and webhooks, one bot for each shop with its private chats and groups. */
export const TELEGRAM_VENDOR: SimulationVendor<TelegramStore> = {
    id: "telegram",
    title: "Telegram",
    portOffset: 5,
    realHosts: [TELEGRAM_HOST],
    settings: [
        // bot libraries check the shape of a token: digits, a colon and 35 characters
        {
            key: "botToken",
            kind: "secret",
            identity: true,
            initial: { prefix: `${TELEGRAM_BOT_ID}:AAsim_`, hex: 29 },
            initialElsewhere: { prefix: "7", digits: 9, tail: { prefix: ":AAsim_", hex: 29 } },
        },
        { key: "privacyMode", kind: "toggle", initial: "true" },
        { key: "webhookSecretToken", kind: "secret", initial: "" },
    ],
    webhook: TELEGRAM_WEBHOOK,
    routes: TELEGRAM_ROUTES,
    actions: TELEGRAM_ACTIONS,
    seed: telegramSeed,
    owns: telegramOwns,
    keep: telegramKeep,
    tell: telegramTell,
    chatPlaces: ["telegram"],
    serverError: telegramServerError,
    expiredToken: telegramUnauthorized,
    notFound: telegramNotFound,
    // a revoked token has no refresh: the bot is locked out while the mode lasts
    expireTokens: () => false,
    webhookTried: telegramHeard,
    secretsIn: tokensIn,
}
