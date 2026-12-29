"use client"

import { useTranslations } from "next-intl"
import { useState } from "react"
import { useWatch } from "react-hook-form"
import { useProfileForm, type ProfileValues } from "@/hooks/rhf"
import { EMAIL_ENDING, PROFILE_COLORS, toStoredPhone } from "@/modules/config"
import type { SimulationProblem, SimulationProfile } from "@/modules/types"
import { useProfileCommands } from "./useProfileCommands"

const EMPTY: ProfileValues = { name: "", emailName: "", phone: "", color: PROFILE_COLORS[0] }

interface Editing {
    readonly id: string | null
    readonly values: ProfileValues
}

/** One input of the profile form as the screen draws it. */
export interface ProfileInputView {
    readonly value: string
    readonly errorMessage: string | undefined
}

/** The open profile form. */
export interface ProfileForm {
    readonly isEditing: boolean
    readonly name: ProfileInputView
    readonly emailName: ProfileInputView
    readonly emailEnding: string
    readonly phone: ProfileInputView
    readonly color: ProfileInputView
}

/** The profile form and the delete question: what they show and what they do. */
export interface ProfileEditor {
    readonly form: ProfileForm | null
    /** The profile asked to be deleted. */
    readonly removing: SimulationProfile | undefined
    readonly isPending: boolean
    readonly problem: SimulationProblem | null
    readonly openCreate: () => void
    readonly openEdit: (profile: SimulationProfile) => void
    readonly askRemove: (profile: SimulationProfile) => void
    readonly change: (key: string, value: string) => void
    readonly save: () => Promise<void>
    readonly remove: () => Promise<boolean>
    readonly close: () => void
}

/** Creating, changing and deleting a profile from one screen. `onCreated` receives the new profile's id. */
export const useProfileEditor = (onCreated: (id: string) => void): ProfileEditor => {
    const t = useTranslations("app.profiles")
    const commands = useProfileCommands()
    const [editing, setEditing] = useState<Editing | null>(null)
    const [removing, setRemoving] = useState<SimulationProfile | undefined>(undefined)
    const form = useProfileForm(editing?.values ?? EMPTY)
    const typed = useWatch({ control: form.control })
    const close = (): void => {
        setEditing(null)
        setRemoving(undefined)
        commands.reset()
    }
    const submit = form.handleSubmit(async (values) => {
        const draft = {
            name: values.name.trim(),
            email: `${values.emailName.trim()}${EMAIL_ENDING}`,
            phone: toStoredPhone(values.phone),
            color: values.color,
        }
        const id = editing?.id ?? null
        const saved = id === null ? await commands.create(draft) : await commands.change(id, draft)
        if (saved === undefined) return
        close()
        if (id === null) onCreated(saved.id)
    })
    const view = (key: keyof ProfileValues): ProfileInputView => ({
        value: typed[key] ?? "",
        errorMessage: form.formState.errors[key]?.message,
    })
    return {
        form:
            editing === null
                ? null
                : {
                      isEditing: editing.id !== null,
                      name: view("name"),
                      emailName: view("emailName"),
                      emailEnding: t("emailEnding", { ending: EMAIL_ENDING }),
                      phone: view("phone"),
                      color: view("color"),
                  },
        removing,
        isPending: commands.isPending,
        problem: commands.problem,
        openCreate: () => setEditing({ id: null, values: EMPTY }),
        openEdit: (profile) =>
            setEditing({
                id: profile.id,
                values: {
                    name: profile.name,
                    emailName: profile.email.replace(EMAIL_ENDING, ""),
                    phone: profile.phone,
                    color: profile.color,
                },
            }),
        askRemove: setRemoving,
        change: (key, value) => {
            if (key === "name" || key === "emailName" || key === "phone" || key === "color") {
                form.setValue(key, value, { shouldDirty: true })
            }
        },
        save: () => submit(),
        remove: async () => {
            const done = removing !== undefined && (await commands.remove(removing.id))
            if (done) close()
            return done
        },
        close,
    }
}
