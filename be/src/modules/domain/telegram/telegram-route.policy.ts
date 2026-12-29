import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import { telegramNotFound, telegramUnauthorized } from "./telegram-answer.policy"
import { botContext, botOfToken } from "./telegram-bot.policy"
import { oldPhotoBytes } from "./telegram-file.policy"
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

const served = (bytes: Buffer | null, type: string): SimulationResponse | null =>
    bytes === null
        ? null
        : { status: 200, headers: { "content-type": type, "x-content-type-options": "nosniff" }, body: bytes }

/** The bytes of a file the bot holds, or null when there is none or they were dropped. */
const heldBytes = (file: TelegramFile | undefined): Buffer | null =>
    file === undefined || file.content === "" ? null : fileBytes(file)

const DOWNLOAD = "application/octet-stream"

/** The types a browser may show by itself; anything else is handed over as a download would be. */
const SHOWN = new Set(["image/png", "image/jpeg"])

const download: SimulationRoute<TelegramStore>["handle"] = (request, context) =>
    withBot(request, context, async (own) => {
        const path = request.params.path ?? ""
        const held = heldBytes(own.state.files.find((file) => file.path === path))
        return served(held ?? (await oldPhotoBytes(own, path)), DOWNLOAD) ?? telegramNotFound()
    })

const preview: SimulationRoute<TelegramStore>["handle"] = ({ params }, { state }) => {
    const file = state.bots.flatMap(({ files }) => files).find(({ id }) => id === params.fileId)
    const type = file?.type ?? ""
    return served(heldBytes(file), SHOWN.has(type) ? type : DOWNLOAD) ?? { status: 404 }
}

/** The Bot API, its files, and the same files for the screens. */
export const TELEGRAM_ROUTES: ReadonlyArray<SimulationRoute<TelegramStore>> = [
    { method: "GET", pattern: "/files/:fileId", access: "open", handle: preview },
    { method: "GET", pattern: "/file/:bot/*path", access: "token", handle: download },
    { method: "GET", pattern: "/:bot/:method", access: "token", handle: call },
    { method: "POST", pattern: "/:bot/:method", access: "token", handle: call },
]
