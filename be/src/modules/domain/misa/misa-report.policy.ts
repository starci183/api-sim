import type { SimulationRoute } from "@modules/platform/simulation-vendor"
import type { MisaStore } from "./misa.contracts"
import { misaOk } from "./misa-answer.policy"
import { lostCallbacks } from "./misa-callback.policy"
import { misaTime } from "./misa-format.policy"
import { MISA_LIMITS, misaRoute } from "./misa-token.policy"
import { misaHistorySchema, misaPageSchema } from "./misa.schema"

const changed = (iso: string, last: string | null | undefined): boolean =>
    !last || misaTime(iso) >= last.replace(" ", "T")

/** What is owed, what the warehouses hold, and the callbacks that were lost. */
export const MISA_REPORT_ROUTES: ReadonlyArray<SimulationRoute<MisaStore>> = [
    misaRoute("POST", "get_list_acc_obj_debt", misaPageSchema, MISA_LIMITS.heavy, (body, { state }) => {
        const rows = state.debts
            .filter((debt) => debt.side === (body.data_type ?? 0) && changed(debt.modifiedAt, body.last_sync_time))
            .map((debt) => {
                const data = state.objects.find((object) => object.id === debt.accountObjectId)?.data
                return {
                    account_object_id: debt.accountObjectId,
                    account_object_code: data?.account_object_code ?? "",
                    account_object_name: data?.account_object_name ?? "",
                    debt_amount: debt.debtAmount,
                    invoice_debt_amount: debt.invoiceDebtAmount,
                }
            })
        return misaOk(rows.slice(body.skip, body.skip + body.take))
    }),
    misaRoute("POST", "get_list_inventory_balance", misaPageSchema, MISA_LIMITS.heavy, (body, { state }) => {
        const rows = state.stock
            .filter(
                (each) =>
                    (!body.stock_id || each.stockId === body.stock_id) && changed(each.modifiedAt, body.last_sync_time),
            )
            .map((each) => {
                const item = state.items.find((candidate) => candidate.id === each.itemId)?.data
                const stock = state.others["3"]?.find((candidate) => candidate.id === each.stockId)?.data
                return {
                    inventory_item_id: each.itemId,
                    inventory_item_code: item?.inventory_item_code ?? "",
                    inventory_item_name: item?.inventory_item_name ?? "",
                    stock_id: each.stockId,
                    stock_code: stock?.stock_code ?? "",
                    stock_name: stock?.stock_name ?? "",
                    quantity_balance: each.quantity,
                    amount_balance: each.amount,
                    unit_price: item?.unit_price ?? 0,
                }
            })
        return misaOk(rows.slice(body.skip, body.skip + body.take))
    }),
    // stock lines are never removed here, so the list of removed ones is empty
    misaRoute("POST", "get_list_inventory_balance_delete", misaPageSchema, MISA_LIMITS.delete, () => misaOk([])),
    misaRoute("POST", "get_call_back_detail_error", misaHistorySchema, MISA_LIMITS.heavy, (body, { state }) => {
        const rows = lostCallbacks(state, body.from_date.replace(" ", "T"), body.to_date.replace(" ", "T"))
        return misaOk(rows.slice(body.skip, body.skip + body.take))
    }),
]
