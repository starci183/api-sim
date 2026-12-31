"use client"

import type { ActOutcome } from "@starci/grammar/common"
import { useTranslations } from "next-intl"
import { useState } from "react"
import { useWatch, type FieldErrors } from "react-hook-form"
import { useSetupFieldForm } from "@/hooks/rhf"
import { useShopScopeStore } from "@/hooks/zustand/shop-scope"
import type { VendorId } from "@/modules/config"
import { pictureFault, readAsDataUrl } from "@/modules/picture"
import type { SetupEditorView, SetupPictureFault, Shop, SimulationVendorView } from "@/modules/types"
import {
    BANK_CHOICES,
    NO_SETUP_VALUES,
    pictureSentence,
    setupRowId,
    targetOfRow,
    titleOfTarget,
    type SetupTarget,
    type SetupValues,
    type SetupWords,
} from "@/modules/setup"
import { useSetupWrite } from "./useSetupWrite"

/** The dialog of a tab. */
export interface SetupEditorRead {
    readonly editor: SetupEditorView | null
    /** The picture that was refused last, at its row. */
    readonly fault: SetupPictureFault | null
    /** True while the question about an account to delete is open. */
    readonly isAsking: boolean
    readonly isPending: boolean
    /** Opens the dialog of a row. */
    readonly press: (id: string) => void
    readonly toggle: (id: string, isOn: boolean) => void
    /** Saves one of a few answers at once. */
    readonly pick: (id: string, choice: string) => void
    readonly change: (key: keyof SetupValues, value: string) => void
    readonly file: (id: string, file: File) => void
    /** Takes a picture away at once; asks first about a bank account. */
    readonly remove: (id: string) => void
    readonly confirmRemove: () => Promise<ActOutcome>
    readonly cancelRemove: () => void
    readonly save: () => void
    readonly close: () => void
}

/** What is wrong in the dialog, by the value it is wrong in. */
type DialogErrors = FieldErrors<SetupValues>

/** The dialog as it is drawn from what stands typed; null while it is shut. */
const editorOf = (title: string | null, typed: Partial<SetupValues>, errors: DialogErrors): SetupEditorView | null =>
    title === null
        ? null
        : {
              title,
              value: typed.value ?? "",
              number: typed.number ?? "",
              holder: typed.holder ?? "",
              choices: BANK_CHOICES,
              numberError: errors.number?.message ?? "",
              holderError: errors.holder?.message ?? "",
          }

/** Changes a bank account in the small dialog, and a picture, a switch or a choice at once. */
export const useSetupEditor = (
    vendor: VendorId,
    shop: Shop | undefined,
    view: SimulationVendorView | undefined,
    words: SetupWords,
): SetupEditorRead => {
    const t = useTranslations("workbench.setup.errors")
    const write = useSetupWrite(vendor, shop)
    const chooseAccount = useShopScopeStore((state) => state.chooseAccount)
    const [target, setTarget] = useState<SetupTarget | null>(null)
    const [start, setStart] = useState<SetupValues>(NO_SETUP_VALUES)
    const [fault, setFault] = useState<SetupPictureFault | null>(null)
    const [asked, setAsked] = useState("")
    const form = useSetupFieldForm(start)
    const typed = useWatch({ control: form.control })
    const { errors } = form.formState
    const title = target === null ? null : titleOfTarget(words, target)

    const close = (): void => setTarget(null)
    const pictureOf = (id: string) => {
        const read = targetOfRow(id, shop, view)
        return read?.target.kind === "shown" ? read.target.field : null
    }
    const sendPicture = async (id: string, file: File): Promise<void> => {
        const field = pictureOf(id)
        if (field === null) return
        const say = (message: string): void => setFault({ id, message })
        const wrong = pictureFault(file)
        if (wrong !== null) return say(t(wrong === "type" ? "pictureType" : "pictureSize"))
        setFault(null)
        await write.declared({ [field]: await readAsDataUrl(file) }, (problem) =>
            say(pictureSentence(problem.message, t)),
        )
    }
    return {
        editor: editorOf(title, typed, errors),
        fault,
        isAsking: asked !== "",
        isPending: write.isPending,
        press: (id) => {
            const read = targetOfRow(id, shop, view)
            if (read === null) return
            setTarget(read.target)
            setStart(read.values)
            form.reset(read.values)
        },
        toggle: (id, isOn) => {
            const [kind, name = ""] = id.split(":")
            if (kind === "shown") return void write.declared({ [name]: isOn })
            void write.setting(name, String(isOn))
        },
        pick: (id, choice) => {
            // which account the app acts for is kept in this browser, not written to the vendor
            if (id === setupRowId.account) return chooseAccount(choice === "" ? null : choice)
            void write.setting(id.split(":")[1] ?? "", choice)
        },
        change: (key, value) => form.setValue(key, value, { shouldValidate: form.formState.isSubmitted }),
        file: (id, file) => void sendPicture(id, file),
        remove: (id) => {
            const field = pictureOf(id)
            if (field === null) return setAsked(id)
            setFault(null)
            void write.declared({ [field]: null })
        },
        confirmRemove: async () => {
            const isGone = await write.removeBank(asked.split(":")[1] ?? "")
            if (isGone) setAsked("")
            return isGone ? "done" : "refused"
        },
        cancelRemove: () => setAsked(""),
        save: () =>
            void form.handleSubmit(async (values) => {
                if (target !== null && (await write.save(target, values))) close()
            })(),
        close,
    }
}
