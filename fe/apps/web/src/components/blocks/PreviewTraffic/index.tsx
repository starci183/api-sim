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
    /** Only the failure, or only the lines, where the people stand between them; both when left out. */
    readonly part?: "failure" | "list"
}

/** What the app under test received from the vendor of the page and asked of it, or from every vendor of the story that plays. */
export const PreviewTraffic = (props: PreviewTrafficProps): ReactElement | null => {
    const t = useTranslations("workbench.stage")
    const labelsOf = useSlotLabels()
    const copy = useTranslations("workbench.copy")
    const traffic = usePreviewTraffic(props.vendor, props.calls)
    if (traffic.isDown) return null
    return (
        <PreviewTrafficBase
            props={{
                words: {
                    title: t("traffic"),
                    empty: t("empty"),
                    emptyHint: t("emptyHint"),
                    replay: t("replay"),
                    log: t("log"),
                    copy: copy("copy"),
                    copied: copy("copied"),
                    copyError: copy("error"),
                },
                rows: traffic.slot,
                labels: labelsOf(t("empty")),
                chosenId: traffic.chosenId,
                chosen: traffic.chosen,
                broken: traffic.failure,
                isReplaying: traffic.isReplaying,
                part: props.part,
            }}
            on={{ choose: traffic.choose, replay: traffic.replay, retry: traffic.reload }}
        />
    )
}
