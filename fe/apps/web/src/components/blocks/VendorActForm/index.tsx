"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useIsPhone, useIsVendorDown, useVendorAct } from "@/hooks/sim"
import { useSlotLabels } from "@/hooks/slot"
import type { VendorId } from "@/modules/config"
import { VendorActFormBase } from "./component"

/** The vendor something is done at. */
type VendorActFormProps = { readonly vendor: VendorId }

/** Doing one thing at a simulated vendor as an invented person. */
export const VendorActForm = (props: VendorActFormProps): ReactElement | null => {
    const t = useTranslations("workbench")
    const labelsOf = useSlotLabels()
    const isDown = useIsVendorDown(props.vendor)
    const isPhone = useIsPhone()
    const act = useVendorAct(props.vendor)
    if (isDown) return null
    return (
        <VendorActFormBase
            props={{
                words: {
                    action: t("act.action"),
                    choosePerson: t("act.choosePerson"),
                    choosePersonRest: t("act.choosePersonRest"),
                    placeholder: t("act.placeholder"),
                    pictureButton: t("act.pictureButton"),
                    pictureChosen: t("act.pictureChosen"),
                    pictureRemove: t("act.pictureRemove"),
                    toggle: t("settings.toggle"),
                },
                form: act.slot,
                labels: { ...labelsOf(t("workspace.empty")), error: t("workspace.actionsError") },
                isPending: act.isPending,
                isPhone,
            }}
            on={{
                choose: act.choose,
                change: act.change,
                picture: act.changePicture,
                person: act.changePerson,
                send: act.send,
                retry: act.reload,
            }}
        />
    )
}
