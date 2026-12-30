"use client"

import { useTranslations } from "next-intl"
import { useState } from "react"
import { useWatch, type FieldErrors } from "react-hook-form"
import { useSetupFieldForm } from "@/hooks/rhf"
import type { VendorId } from "@/modules/config"
import { pictureFault, readAsDataUrl } from "@/modules/picture"
import type {
    SetupEditorKind,
    Shop,
    ShopPlaceAccount,
    SimulationVendorView,
    VendorAccountField,
    WorkbenchChoice,
} from "@/modules/types"
import {
    choicesOfTarget,
    isTargetRemovable,
    NO_SETUP_VALUES,
    ownRuleOf,
    pictureSentence,
    profileOfRow,
    targetOfRow,
    titleOfTarget,
    type SetupTarget,
    type SetupValues,
    setupRowId,
    type SetupWords,
} from "@/modules/setup"
import { useSetupWrite, type SetupWrite } from "./useSetupWrite"
import { useShops } from "./useShops"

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

/** What stands typed, and what is said of it. */
const typedOf = (
    typed: Partial<SetupValues>,
    errors: FieldErrors<SetupValues>,
    fault: string,
): Pick<OpenEditor, "value" | "number" | "holder" | "error" | "numberError" | "holderError"> => ({
    value: typed.value ?? "",
    number: typed.number ?? "",
    holder: typed.holder ?? "",
    error: fault || (errors.value?.message ?? ""),
    numberError: errors.number?.message ?? "",
    holderError: errors.holder?.message ?? "",
})

/**
 * Saves what the vendor calls an account by. An identity another shop holds is said at the field: before the write where
 * the tab knows that shop, from the refusal where it does not.
 */
const saveField = async (
    write: SetupWrite,
    field: VendorAccountField,
    value: string,
    others: ReadonlyArray<ShopPlaceAccount | undefined>,
    refuse: (message: string) => void,
    taken: string,
): Promise<boolean> => {
    // nothing was typed into the box of a secret: sending it would delete the one that stands
    if (field.isSecret && value === "") return true
    if (field.isIdentity && others.some((other) => other?.fields[field.key] === value)) {
        refuse(taken)
        return false
    }
    return write.declared({ fields: { [field.key]: value } }, (message) =>
        refuse(message.includes("Another shop already has") ? taken : message),
    )
}

/** A target that may hold a picture. */
type PictureTarget = Extract<SetupTarget, Record<"kind", "profile" | "shown">>

/** Saves a picture, or takes it away, where the open target says it stands. */
const savePicture = (
    write: SetupWrite,
    target: PictureTarget,
    picture: string | null,
    refused?: (message: string) => void,
): Promise<boolean> =>
    target.kind === "profile"
        ? write.profile(target.place, target.field, picture, refused)
        : write.declared({ [target.field]: picture }, refused)

/** Opens, checks and saves the one value a row names. */
export const useSetupEditor = (
    vendor: VendorId,
    shop: Shop | undefined,
    view: SimulationVendorView | undefined,
    words: SetupWords,
): SetupEditorRead => {
    const t = useTranslations("workbench.setup.errors")
    const write = useSetupWrite(vendor, shop)
    const { shops } = useShops()
    const [target, setTarget] = useState<SetupTarget | null>(null)
    const [start, setStart] = useState<SetupValues>(NO_SETUP_VALUES)
    const [fault, setFault] = useState("")
    const field = target?.kind === "profile" || target?.kind === "shown" ? target.field : (target?.kind ?? "")
    const form = useSetupFieldForm(field, start, ownRuleOf(words, target))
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
        if (target?.kind !== "profile" && target?.kind !== "shown") return
        const wrong = pictureFault(file)
        if (wrong !== null) return setFault(t(wrong === "type" ? "pictureType" : "pictureSize"))
        const refuse = (message: string): void => setFault(pictureSentence(message, t))
        await closeWhen(savePicture(write, target, await readAsDataUrl(file), refuse))
    }
    const editorOf = (held: SetupTarget): OpenEditor => ({
        ...titleOfTarget(words, held),
        ...typedOf(typed, errors, fault),
        choices: choicesOfTarget(words, held),
        isRemovable: isTargetRemovable(shop, held, vendor),
    })
    const others = shops.filter((each) => each.id !== shop?.id).map((each) => each.places[vendor])

    return {
        editor: target === null ? null : editorOf(target),
        isPending: write.isPending,
        press,
        toggle: (id, isOn) => {
            const [kind, name = ""] = id.split(":")
            if (kind === "shown") return void write.declared({ [name]: isOn })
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
            if (target?.kind === "profile" || target?.kind === "shown") {
                void closeWhen(savePicture(write, target, null))
            }
            if (target?.kind === "bank") void closeWhen(write.removeBank(target.id))
            if (target?.kind === "field") void closeWhen(write.declared({ fields: { [target.field.key]: "" } }))
        },
        save: () =>
            void form.handleSubmit(async (values) => {
                if (target === null) return
                if (target.kind !== "field") return closeWhen(write.save(target, values))
                await closeWhen(
                    saveField(write, target.field, values.value.trim(), others, setFault, t("identityTaken")),
                )
            })(),
        close,
    }
}
