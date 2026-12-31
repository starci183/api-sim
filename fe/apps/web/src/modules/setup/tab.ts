import { registeredHooksOf } from "@/modules/simulation"
import type { SetupGroup, SetupRow, SetupTab, SimulationVendorView, WebhookState } from "@/modules/types"
import { setupRowId } from "./rows"

/** The groups that connect the app; every other one is what customers see, or the bank accounts. */
const CONNECTIONS: ReadonlySet<string> = new Set(["app", "connect"])

/** The values the vendor takes from the app to reach it; every other text is a key the app takes from the vendor. */
const ASKED_OF_THE_APP = /^setting:(notification|hook|callback|webhookAuth|appUsername|appPassword)|Url$/

const isOption = (row: SetupRow): boolean =>
    row.look === undefined ? row.id !== setupRowId.account : ASKED_OF_THE_APP.test(row.id)

/** The same rows in the order a person works through them. */
export const tabOf = (groups: ReadonlyArray<SetupGroup>): SetupTab => {
    const rows = groups.filter((group) => CONNECTIONS.has(group.id)).flatMap((group) => group.rows)
    const rest = rows.filter((row) => row.id !== setupRowId.webhook)
    return {
        webhook: rows.find((row) => row.id === setupRowId.webhook),
        keys: rest.filter((row) => !isOption(row)),
        options: rest.filter((row) => isOption(row)),
        groups: groups.filter((group) => !CONNECTIONS.has(group.id)),
    }
}

/** Whether the vendor reaches the app: nowhere to send, sending, or the last webhook was refused. */
export const webhookStateOf = (view: SimulationVendorView): WebhookState => {
    const last = view.deliveries.find((each) => each.attempts.length > 0)
    const hasAddress = view.settings.webhookUrl !== "" || registeredHooksOf(view.state).some((hook) => hook.isActive)
    if (!hasAddress && last === undefined) return "none"
    return last !== undefined && last.attempts.at(-1)?.failure !== null ? "failed" : "open"
}
