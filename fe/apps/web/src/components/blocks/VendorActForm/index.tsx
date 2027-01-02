"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useIsPhone, useIsVendorDown, useVendorAct } from "@/hooks/sim"
import { mapSlot, useSlotLabels } from "@/hooks/slot"
import type { VendorId } from "@/modules/config"
import { VendorActFormBase } from "./component"

/** The vendor something is done at. */
type VendorActFormProps = {
    readonly vendor: VendorId
    /**
     * Beside a desk: only these actions, as a short list, and without the person, who is chosen over it. The jobs that
     * belong to a record stand on its row.
     */
    readonly only?: ReadonlyArray<string>
    /** Beside a staff app no people stand, so a job of the short list asks for its person in the form. */
    readonly asksWho?: boolean
    /** The form stands on the grey beside the white pane, where no accent button stands. */
    readonly isOnGrey?: boolean
}

/** Doing one thing at a simulated vendor as an invented person. */
export const VendorActForm = (props: VendorActFormProps): ReactElement | null => {
    const only = props.only?.map((id) => `${props.vendor}.${id}`)
    const t = useTranslations("workbench")
    const labelsOf = useSlotLabels()
    const isDown = useIsVendorDown(props.vendor)
    const isPhone = useIsPhone()
    const act = useVendorAct(props.vendor, only)
    // a short list with nothing to offer is not there at all
    if (isDown || (only !== undefined && act.slot.isEmpty === true)) return null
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
                form:
                    only === undefined
                        ? act.slot
                        : mapSlot(act.slot, (form) => ({
                              ...form,
                              person: props.asksWho === true ? form.person : null,
                          })),
                isList: only !== undefined,
                isOnGrey: props.isOnGrey === true,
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
