import { SAMPLE_SHOP_COPY, type SimulationVendor } from "@modules/platform/simulation-vendor"
import { TELEGRAM_ACTIONS } from "./telegram-action.policy"
import { telegramNotFound, telegramServerError, telegramUnauthorized } from "./telegram-answer.policy"
import { tokensIn } from "./telegram-identity.policy"
import { TELEGRAM_ROUTES } from "./telegram-route.policy"
import { telegramSeed } from "./telegram-seed.policy"
import { telegramKeep, telegramOwns, telegramTell } from "./telegram-shop.policy"
import { TELEGRAM_WEBHOOK, telegramHeard } from "./telegram-webhook.policy"
import type { TelegramStore } from "./telegram.contracts"
import { TELEGRAM_BOT_ID, TELEGRAM_HOST } from "./telegram.templates"

const HANDLE: RegExp = /^[A-Za-z0-9][A-Za-z0-9._]{1,29}$/
const HANDLE_REFUSAL = "The name in links must have 2 to 30 letters, digits, dots or underscores."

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
    account: {
        shows: ["logo", "description", "greeting"],
        fields: [
            {
                key: "handle",
                pattern: HANDLE,
                refusal: HANDLE_REFUSAL,
                initial: "tiem_mau_sim_bot",
                initialElsewhere: (shopId) => `${shopId.replaceAll("-", "_")}_bot`,
            },
        ],
        sample: { greeting: SAMPLE_SHOP_COPY.greeting },
    },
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
