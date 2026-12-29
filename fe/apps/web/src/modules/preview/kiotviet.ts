import "server-only"
import { getTranslations } from "next-intl/server"
import type { NamedCall } from "@/modules/types"

/** What the desk of KiotViet calls the calls of the app; of several paths that fit, the longest names the call. */
export const readKiotVietCalls = async (): Promise<ReadonlyArray<NamedCall>> => {
    const t = await getTranslations("workbench.calls.kiotviet")
    return [
        { method: "POST", path: "/connect/token", label: t("token") },
        { method: "POST", path: "/webhooks", label: t("register") },
        { method: "DELETE", path: "/webhooks", label: t("unregister") },
        { method: "GET", path: "/webhooks", label: t("hooks") },
        { method: "POST", path: "/orders", label: t("addOrder") },
        { method: "PUT", path: "/orders", label: t("changeOrder") },
        { method: "POST", path: "/invoices", label: t("addInvoice") },
        { method: "PUT", path: "/invoices", label: t("changeInvoice") },
        { method: "DELETE", path: "/invoices", label: t("cancelInvoice") },
        { method: "POST", path: "/customers", label: t("addCustomer") },
        { method: "PUT", path: "/customers", label: t("changeCustomer") },
        { method: "DELETE", path: "/customers", label: t("removeCustomer") },
        { method: "GET", path: "/products", label: t("products") },
        { method: "GET", path: "/customers", label: t("customers") },
        { method: "GET", path: "/orders", label: t("orders") },
        { method: "GET", path: "/invoices", label: t("invoices") },
        { method: "GET", path: "/", label: t("read") },
    ]
}
