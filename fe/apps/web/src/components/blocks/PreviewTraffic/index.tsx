"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { usePreviewTraffic } from "@/hooks/sim"
import { useSlotLabels } from "@/hooks/slot"
import type { VendorId } from "@/modules/config"
import type { VendorCalls } from "@/modules/types"
import { PreviewTrafficBase } from "./component"

type PreviewTrafficProps = {
    /** The vendor of the page; left out on a page of no vendor, where only a playing story has any. */
    readonly vendor?: VendorId
    /** What the calls of the app are named, at every vendor a story may reach. */
    readonly calls: VendorCalls
}

/** What the app under test received from the vendor of the page and asked of it, or from every vendor of the story that plays. */
export const PreviewTraffic = (props: PreviewTrafficProps): ReactElement | null => {
    const t = useTranslations("workbench.stage")
    const labelsOf = useSlotLabels()
    const traffic = usePreviewTraffic(props.vendor, props.calls)
    if (traffic.isDown) return null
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
                contentHref: traffic.contentHref,
                isReplaying: traffic.isReplaying,
            }}
            on={{ choose: traffic.choose, replay: traffic.replay, retry: traffic.reload }}
        />
    )
}
