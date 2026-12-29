"use client"

import { useTranslations } from "next-intl"
import { useState } from "react"
import { useWatch } from "react-hook-form"
import { useSetupFieldForm } from "@/hooks/rhf"
import type { VendorId } from "@/modules/config"
import { pictureFault, readAsDataUrl } from "@/modules/picture"
import type { SetupEditorKind, Shop, SimulationVendorView, WorkbenchChoice } from "@/modules/types"
import {
    choicesOfTarget,
    isTargetRemovable,
    NO_SETUP_VALUES,
    profileOfRow,
    targetOfRow,
    titleOfTarget,
    type SetupTarget,
    type SetupValues,
    setupRowId,
    type SetupWords,
} from "@/modules/setup"
import { useSetupWrite } from "./useSetupWrite"

/** The open editor, ready to draw. */
export interface OpenEditor {
    readonly title: string
    readonly hint: string
    readonly kind: SetupEditorKind
    readonly value: string
    readonly number: string
    readonly holder: string
    readonly choices: ReadonlyArray<WorkbenchChoice>
    readonly error: string
    readonly numberError: string
    readonly holderError: string
    readonly isRemovable: boolean
}

/** Editing one value of a tab. */
export interface SetupEditorRead {
    readonly editor: OpenEditor | null
    readonly isPending: boolean
    /** Opens the editor of a row; false for a row that has none. */
    readonly press: (id: string) => boolean
    readonly toggle: (id: string, isOn: boolean) => void
    readonly change: (key: keyof SetupValues, value: string) => void
    readonly file: (file: File) => void
    readonly remove: () => void
    readonly save: () => void
    readonly close: () => void
}

/** Opens, checks and saves the one value a row names. */
export const useSetupEditor = (
    vendor: VendorId,
    shop: Shop | undefined,
    view: SimulationVendorView | undefined,
    words: SetupWords,
): SetupEditorRead => {
    const t = useTranslations("workbench.setup.errors")
    const write = useSetupWrite(vendor, shop)
    const [target, setTarget] = useState<SetupTarget | null>(null)
    const [start, setStart] = useState<SetupValues>(NO_SETUP_VALUES)
    const [fault, setFault] = useState("")
    const field = target?.kind === "profile" ? target.field : (target?.kind ?? "")
    const form = useSetupFieldForm(field, start)
    const typed = useWatch({ control: form.control })
    const { errors } = form.formState

    const close = (): void => {
        setTarget(null)
        setFault("")
    }
    const closeWhen = async (saved: Promise<boolean>): Promise<void> => {
        if (await saved) close()
    }
    const press = (id: string): boolean => {
        const read = targetOfRow(id, shop, view)
        if (read === null) return id !== setupRowId.address
        setTarget(read.target)
        setStart(read.values)
        setFault("")
        form.reset(read.values)
        return true
    }
    const sendPicture = async (file: File): Promise<void> => {
        if (target?.kind !== "profile") return
        const wrong = pictureFault(file)
        if (wrong !== null) return setFault(t(wrong === "type" ? "pictureType" : "pictureSize"))
        await closeWhen(write.profile(target.place, target.field, await readAsDataUrl(file)))
    }
    const editorOf = (held: SetupTarget): OpenEditor => ({
        ...titleOfTarget(words, held),
        value: typed.value ?? "",
        number: typed.number ?? "",
        holder: typed.holder ?? "",
        choices: choicesOfTarget(words, held),
        error: fault || (errors.value?.message ?? ""),
        numberError: errors.number?.message ?? "",
        holderError: errors.holder?.message ?? "",
        isRemovable: isTargetRemovable(shop, held),
    })

    return {
        editor: target === null ? null : editorOf(target),
        isPending: write.isPending,
        press,
        toggle: (id, isOn) => {
            const profile = profileOfRow(id)
            if (profile !== null) void write.profile(profile.place, profile.field, isOn)
            else void write.setting(id.split(":")[1] ?? "", String(isOn))
        },
        change: (key, value) => {
            setFault("")
            form.setValue(key, value, { shouldValidate: form.formState.isSubmitted })
        },
        file: (file) => void sendPicture(file),
        remove: () => {
            if (target?.kind === "profile") void closeWhen(write.profile(target.place, target.field, null))
            if (target?.kind === "bank") void closeWhen(write.removeBank(target.id))
        },
        save: () =>
            void form.handleSubmit(async (values) => {
                if (target !== null) await closeWhen(write.save(target, values))
            })(),
        close,
    }
}
