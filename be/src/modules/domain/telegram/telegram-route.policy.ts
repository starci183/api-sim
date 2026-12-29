import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import { telegramNotFound, telegramUnauthorized } from "./telegram-answer.policy"
import { botContext, botOfToken } from "./telegram-bot.policy"
import { fileBytes } from "./telegram-lookup.policy"
import type { TelegramContext } from "./telegram-method.contracts"
import { runMethod } from "./telegram-method.policy"
import { paramsOfRequest } from "./telegram-params.policy"
import type { TelegramFile, TelegramStore } from "./telegram.contracts"

/** The work of a call with the context of the bot whose token stands in its path. */
type BotWork = (context: TelegramContext) => SimulationResponse | Promise<SimulationResponse>

/** Finds the bot by the token in the first part of the path, or refuses the call. */
const withBot = (
    { params }: SimulationRequest,
    context: SimulationContext<TelegramStore>,
    work: BotWork,
): SimulationResponse | Promise<SimulationResponse> => {
    const token = /^bot(.+)$/.exec(params.bot ?? "")?.[1]
    if (token === undefined) return telegramNotFound()
    const bot = botOfToken(context, token)
    return bot ? work(botContext(context, bot)) : telegramUnauthorized()
}

const call: SimulationRoute<TelegramStore>["handle"] = (request, context) =>
    withBot(request, context, (own) => runMethod(request.params.method ?? "", () => paramsOfRequest(request), own))

const served = (file: TelegramFile | undefined, type?: string): SimulationResponse | null =>
    file === undefined || file.content === ""
        ? null
        : {
              status: 200,
              headers: { "content-type": type ?? file.type, "x-content-type-options": "nosniff" },
              body: fileBytes(file),
          }

/** The types a browser may show by itself; anything else is handed over as a download would be. */
const SHOWN = new Set(["image/png", "image/jpeg"])

const download: SimulationRoute<TelegramStore>["handle"] = (request, context) =>
    withBot(request, context, ({ state }) => {
        const file = state.files.find(({ path }) => path === request.params.path)
        return served(file, "application/octet-stream") ?? telegramNotFound()
    })

const preview: SimulationRoute<TelegramStore>["handle"] = ({ params }, { state }) => {
    const file = state.bots.flatMap(({ files }) => files).find(({ id }) => id === params.fileId)
    return served(file, SHOWN.has(file?.type ?? "") ? undefined : "application/octet-stream") ?? { status: 404 }
}

/** The Bot API, its files, and the same files for the screens. */
export const TELEGRAM_ROUTES: ReadonlyArray<SimulationRoute<TelegramStore>> = [
    { method: "GET", pattern: "/files/:fileId", access: "open", handle: preview },
    { method: "GET", pattern: "/file/:bot/*path", access: "token", handle: download },
    { method: "GET", pattern: "/:bot/:method", access: "token", handle: call },
    { method: "POST", pattern: "/:bot/:method", access: "token", handle: call },
]
