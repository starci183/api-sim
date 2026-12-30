import type { SimulationRoute } from "@modules/platform/simulation-vendor"
import type { MisaStore } from "./misa.contracts"
import { misaBadParam, misaOk } from "./misa-answer.policy"
import { misaGuid } from "./misa-format.policy"
import { MISA_MESSAGES } from "./messages/misa.messages"
import { MISA_LIMITS, misaRoute } from "./misa-token.policy"
import { misaCompanySchema } from "./misa.schema"

const TAX_CODE_DIGITS = 10

/** An invented tax code, the same for the same company at every call. */
const taxCodeOf = (companyCode: string): string =>
    [...misaGuid("tax", companyCode).replaceAll("-", "")]
        .slice(0, TAX_CODE_DIGITS)
        .map((digit) => Number.parseInt(digit, 16) % TAX_CODE_DIGITS)
        .join("")

/** The name of the company, or of the branch asked for; null when the books hold no such unit. */
const nameOf = (state: MisaStore, branchId: string | null | undefined): string | null => {
    if (!branchId) return state.companyName
    const unit = state.others["6"]?.find((entry) => entry.id === branchId)
    return unit ? unit.name : null
}

/**
 * `POST /apis/amiskt/v1/get_company_info`: who the books belong to. MISA answers `Data` as a text and does not name what
 * it holds; the three fields are the simulator's assumption.
 */
export const MISA_COMPANY_ROUTE: SimulationRoute<MisaStore> = misaRoute(
    "POST",
    "get_company_info",
    misaCompanySchema,
    MISA_LIMITS.heavy,
    (body, { state }) => {
        const name = nameOf(state, body.branch_id)
        if (name === null) return misaBadParam("branch_id is not a unit of the company.")
        return misaOk(
            JSON.stringify({
                company_name: name,
                company_address: MISA_MESSAGES.vi["seed.address"] ?? "",
                company_tax_code: taxCodeOf(state.companyCode),
            }),
        )
    },
)
