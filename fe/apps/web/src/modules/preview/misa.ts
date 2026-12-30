import "server-only"
import { getTranslations } from "next-intl/server"
import type { PreviewFilling } from "@/modules/types"

/** What stands beside the books of MISA AMIS. */
export const readMisaPreview = async (): Promise<PreviewFilling> => {
    const t = await getTranslations("workbench.calls.misa")
    const api = "/apis/amiskt/v1"
    return {
        vendor: "misa",
        screens: null,
        desk: {
            jobs: ["add-customer", "add-item", "debt", "stock-move", "connection", "next-processing"],
            // what the accountant's app has no button for: the figures of the books, and how the next request ends
            asideJobs: ["debt", "stock-move", "next-processing"],
            skin: "window",
        },
        quick: [],
        calls: [
            { method: "POST", path: `${api}/token`, label: t("token") },
            { method: "POST", path: `${api}/save`, label: t("voucher") },
            { method: "DELETE", path: `${api}/delete`, label: t("remove") },
            { method: "POST", path: `${api}/get_voucher_request_status`, label: t("status") },
            { method: "POST", path: `${api}/get_dictionary`, label: t("catalogue") },
            { method: "POST", path: `${api}/save_dictionary`, label: t("saveCatalogue") },
            { method: "POST", path: `${api}/get_list_acc_obj_debt`, label: t("debt") },
            { method: "POST", path: `${api}/get_list_inventory_balance`, label: t("stock") },
        ],
    }
}
