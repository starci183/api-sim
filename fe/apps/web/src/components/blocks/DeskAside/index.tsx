"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useDeskStage } from "@/hooks/desk"
import { useFocusScreen } from "@/hooks/effects"
import { usePreviewPaneStore } from "@/hooks/zustand/preview-pane"
import type { VendorId } from "@/modules/config"
import { DeskAsideBase } from "./component"

/** The desk whose open record is read. */
type DeskAsideProps = { readonly vendor: VendorId; readonly start?: string | undefined }

/** The jobs of the open record that the vendor's app has no button for. */
export const DeskAside = (props: DeskAsideProps): ReactElement => {
    const t = useTranslations("workbench.desk")
    const stage = useDeskStage(props.vendor, undefined, props.start)
    const row = stage.view?.row ?? null
    const uncover = usePreviewPaneStore((state) => state.uncover)
    const focusScreen = useFocusScreen()
    const jobs = (row?.jobs ?? []).filter((job) => job.aside !== undefined)
    return (
        <DeskAsideBase
            props={{ title: t("aside"), jobs, isPending: stage.view?.isPending ?? false }}
            on={{
                press: (job) => {
                    stage.on.press(row?.id ?? "", job)
                    uncover()
                    focusScreen()
                },
            }}
        />
    )
}
