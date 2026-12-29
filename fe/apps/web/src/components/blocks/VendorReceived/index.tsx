"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useIsVendorDown, useVendorReceived } from "@/hooks/sim"
import { useSlotLabels } from "@/hooks/slot"
import { VENDORS, type VendorId } from "@/modules/config"
import { vendorLogHref } from "@/modules/routes"
import { VendorReceivedBase } from "./component"

/** The vendor whose webhooks are shown. */
type VendorReceivedProps = { readonly vendor: VendorId }

/** What the app under test received from one vendor. */
export const VendorReceived = (props: VendorReceivedProps): ReactElement | null => {
    const t = useTranslations("workbench.received")
    const copy = useTranslations("workbench.copy")
    const labelsOf = useSlotLabels()
    const isDown = useIsVendorDown(props.vendor)
    const received = useVendorReceived(props.vendor)
    // Google and KiotViet are told where to send by a call, so their first notice says which one
    const firstKeyOf: Partial<Record<VendorId, "firstWatch" | "firstRegister">> = {
        google: "firstWatch",
        kiotviet: "firstRegister",
    }
    const first = firstKeyOf[props.vendor] ?? "first"
    if (isDown) return null
    return (
        <VendorReceivedBase
            props={{
                words: {
                    title: t("title"),
                    earlier: t("earlier"),
                    unsent: t("unsent"),
                    log: t("log", { vendor: VENDORS[props.vendor].name }),
                    first: t(first),
                    firstHint: t(`${first}Hint`),
                    silent: t("silent"),
                    silentHint: t("silentHint"),
                    tries: t("tries"),
                    headers: t("headers", { vendor: VENDORS[props.vendor].company }),
                    body: t("bodyTitle"),
                    answer: t("answer"),
                    signed: t("signed"),
                    resend: t("failure.resend"),
                    sending: t("sending"),
                    code: { copy: copy("copy"), copied: copy("copied"), copyError: copy("error") },
                },
                received: received.slot,
                labels: labelsOf(t("first")),
                logHref: vendorLogHref(props.vendor),
                isReplaying: received.isReplaying,
            }}
            on={{ replay: received.replay, retry: received.reload }}
        />
    )
}
