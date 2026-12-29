import "server-only"
import { getTranslations } from "next-intl/server"
import type { NamedCall } from "@/modules/types"

/** What the calls of the app to MISA AMIS are named on its preview. */
export const readMisaCalls = async (): Promise<ReadonlyArray<NamedCall>> => {
    const t = await getTranslations("workbench.calls.misa")
    const api = "/apis/amiskt/v1"
    return [
        { method: "POST", path: `${api}/token`, label: t("token") },
        { method: "POST", path: `${api}/save`, label: t("voucher") },
        { method: "DELETE", path: `${api}/delete`, label: t("remove") },
        { method: "POST", path: `${api}/get_voucher_request_status`, label: t("status") },
        { method: "POST", path: `${api}/get_dictionary`, label: t("catalogue") },
        { method: "POST", path: `${api}/save_dictionary`, label: t("saveCatalogue") },
        { method: "POST", path: `${api}/get_list_acc_obj_debt`, label: t("debt") },
        { method: "POST", path: `${api}/get_list_inventory_balance`, label: t("stock") },
    ]
}
