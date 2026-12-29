"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useIsVendorDown, usePreviewTraffic } from "@/hooks/sim"
import { useSlotLabels } from "@/hooks/slot"
import type { VendorId } from "@/modules/config"
import { logLineHref } from "@/modules/routes"
import type { NamedCall } from "@/modules/types"
import { PreviewTrafficBase } from "./component"

/** The vendor, and what its preview calls the calls of the app. */
type PreviewTrafficProps = { readonly vendor: VendorId; readonly calls: ReadonlyArray<NamedCall> }

/** What the app under test received from one vendor and asked of it. */
export const PreviewTraffic = (props: PreviewTrafficProps): ReactElement | null => {
    const t = useTranslations("workbench.stage")
    const labelsOf = useSlotLabels()
    const isDown = useIsVendorDown(props.vendor)
    const traffic = usePreviewTraffic(props.vendor, props.calls)
    if (isDown) return null
    return (
        <PreviewTrafficBase
            props={{
                words: {
                    title: t("traffic"),
                    empty: t("empty"),
                    emptyHint: t("emptyHint"),
                    chosen: t("chosen"),
                    replay: t("replay"),
                    content: t("content"),
                },
                rows: traffic.slot,
                labels: labelsOf(t("empty")),
                chosenId: traffic.chosenId,
                detail: traffic.detail,
                contentHref: logLineHref(props.vendor, traffic.chosenId),
                isReplaying: traffic.isReplaying,
            }}
            on={{ choose: traffic.choose, replay: traffic.replay, retry: traffic.reload }}
        />
    )
}
