import type { SimulationContext, SimulationRequest, SimulationRoute } from "@modules/platform/simulation"
import type { ZaloConversation } from "./zalo.contracts"
import type { ZaloStore } from "./zalo-store.contracts"
import { zaloError, zaloOk } from "./zalo-answer.policy"
import { parsedText } from "./zalo-body.policy"
import { zaloRoute } from "./zalo-route.policy"
import { zaloUserId } from "./zalo-secret.policy"
import { zaloUserQuerySchema } from "./zalo.schema"

const PAGE = 15

const followers = (state: ZaloStore): Array<ZaloConversation> => state.conversations.filter((chat) => chat.following)

// the day in Vietnam, written dd/MM/yyyy
const dayOf = (at: string): string =>
    new Date(Date.parse(at) + 7 * 3_600_000).toISOString().slice(0, 10).split("-").reverse().join("/")

const queryOf = (request: SimulationRequest) => parsedText(request.query.get("data") ?? "{}", zaloUserQuerySchema)

const account = zaloRoute("GET", "/v2.0/oa/getoa", (_, context) =>
    zaloOk({
        oa_id: context.state.account.id,
        name: context.state.account.name,
        description: context.state.account.description,
        oa_alias: "tiemmau",
        is_verified: true,
        oa_type: 2,
        num_follower: followers(context.state).length,
    }),
)

const detail = (request: SimulationRequest, context: SimulationContext<ZaloStore>) => {
    const query = queryOf(request)
    const chat = context.state.conversations.find((candidate) => candidate.userId === query?.user_id)
    if (!chat) return zaloError(-201, "user_id is invalid!")
    const profile = context.profiles.find((candidate) => candidate.id === chat.profileId)
    return zaloOk({
        user_id: chat.userId,
        user_id_by_app: zaloUserId("app", chat.profileId),
        display_name: profile?.name ?? "",
        user_is_follower: chat.following,
        ...(chat.lastCustomerAt === null ? {} : { user_last_interaction_date: dayOf(chat.lastCustomerAt) }),
    })
}

/** The page of customers a list asks for, or null when `data` is wrong. */
const pageOf = (request: SimulationRequest, chats: ReadonlyArray<ZaloConversation>) => {
    const query = queryOf(request)
    if (!query) return null
    const offset = query.offset ?? 0
    const users = chats.slice(offset, offset + (query.count ?? PAGE)).map((chat) => ({ user_id: chat.userId }))
    return { offset, users }
}

/** The list of `v3.0` and the older follower list, which many apps still call. */
const list = (pattern: string, name: "users" | "followers"): SimulationRoute<ZaloStore> =>
    zaloRoute("GET", pattern, (request, context) => {
        const chats = followers(context.state)
        const page = pageOf(request, chats)
        if (!page) return zaloError(-201, "data is invalid!")
        return zaloOk({ total: chats.length, count: page.users.length, offset: page.offset, [name]: page.users })
    })

/** The account and its customers. */
export const ZALO_OA_ROUTES: ReadonlyArray<SimulationRoute<ZaloStore>> = [
    account,
    zaloRoute("GET", "/v3.0/oa/user/detail", detail),
    list("/v3.0/oa/user/getlist", "users"),
    list("/v2.0/oa/getfollowers", "followers"),
]
