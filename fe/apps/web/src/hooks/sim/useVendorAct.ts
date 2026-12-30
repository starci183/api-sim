"use client"

import { useTranslations } from "next-intl"
import { useState } from "react"
import { useFocusHome } from "@/hooks/effects"
import { usePostSimActionSwr } from "@/hooks/swr"
import { useVendorSilenceStore } from "@/hooks/zustand/vendor-silence"
import { PROFILES_SOURCE } from "@/modules/action-form"
import { personToneOf, type VendorId } from "@/modules/config"
import type {
    ActionValue,
    DataSlot,
    SimulationAction,
    WorkbenchField,
    WorkbenchForm,
    WorkbenchOutcome,
    WorkbenchPerson,
} from "@/modules/types"
import { useActionForm, type ActionDraft, type ActionFormState } from "./useActionForm"
import { useActionOutcome } from "./useActionOutcome"
import { NOTHING_CHOSEN } from "./sim.shared"
import { useActionWords } from "./useActionWords"
import { useSimulationWrite } from "./useSimulationWrite"
import { useVendorView } from "./useVendorView"

/** The left side of the workbench: one thing a person does, and doing it. */
export interface VendorActRead {
    readonly slot: DataSlot<WorkbenchForm>
    readonly isPending: boolean
    readonly choose: (actionId: string) => void
    readonly change: (name: string, value: ActionValue) => void
    /** Puts a picture file into a field, as the data URL the vendor takes. */
    readonly changePicture: (name: string, file: File) => void
    readonly changePerson: (profileId: string) => void
    readonly send: () => void
    /** Sends the form and resolves whether the vendor took it; false for a form with problems too. */
    readonly sendAndTell: () => Promise<boolean>
    readonly reload: () => void
}

/** What an action left to say, kept until the next one. */
interface Said {
    readonly actionId: string
    readonly outcome: WorkbenchOutcome | null
    /** The address in the settings at that time; saving another one takes the words away. */
    readonly webhookUrl: string
}

/** A file as a data URL; one that cannot be read gives an empty text, which clears the field. */
const asDataUrl = (file: File): Promise<string> =>
    new Promise((resolve) => {
        const reader = new FileReader()
        reader.addEventListener("loadend", () => resolve(typeof reader.result === "string" ? reader.result : ""))
        reader.readAsDataURL(file)
    })

/** Two short fields that belong together: the second stands beside the first. */
const BESIDE: Readonly<Record<string, string>> = { end: "start", column: "row" }

const inRows = (fields: ReadonlyArray<WorkbenchField>): ReadonlyArray<ReadonlyArray<WorkbenchField>> =>
    fields.reduce<ReadonlyArray<ReadonlyArray<WorkbenchField>>>((rows, field) => {
        const last = rows.at(-1)
        return last !== undefined && last.at(-1)?.name === BESIDE[field.name]
            ? [...rows.slice(0, -1), [...last, field]]
            : [...rows, [field]]
    }, [])

/** Who does it, for an action whose request names a person. */
const personOf = (form: ActionFormState, draft: ActionDraft, role: string): WorkbenchPerson | null => {
    const field = draft.fields.find((each) => each.field.source === PROFILES_SOURCE)
    if (field === undefined) return null
    const person = form.profiles?.find((each) => each.id === field.value) ?? form.profile
    if (person === undefined) return null
    return {
        id: person.id,
        name: person.name,
        role,
        tone: personToneOf(person.color),
        people: (form.profiles ?? []).map((each) => ({ id: each.id, label: each.name })),
    }
}

/** True while a picture is chosen; the button that takes it back is gone with it. */
const hasPicture = (draft: ActionDraft | undefined): boolean =>
    draft?.fields.some((each) => each.field.kind === "picture" && each.value !== "") === true

/**
 * One thing done at a vendor by an invented person: its form in the reader's words and its one send. A server that names
 * no action of the vendor leaves the form empty: there is nothing to fill in.
 */
export const useVendorAct = (vendor: VendorId, only?: ReadonlyArray<string>): VendorActRead => {
    const t = useTranslations("workbench.act")
    const form = useActionForm(vendor, only)
    const words = useActionWords(vendor, form.profiles)
    const outcomeOf = useActionOutcome()
    const { view, reload, refresh } = useVendorView(vendor)
    const setSilentAfter = useVendorSilenceStore((state) => state.setSilentAfter)
    const webhookUrl = view?.settings.webhookUrl ?? ""
    const post = usePostSimActionSwr()
    const write = useSimulationWrite()
    const [said, setSaid] = useState<Said | null>(null)
    const { draft } = form
    useFocusHome(String(hasPicture(draft)), t("pictureButton"))

    const formOf = (open: ActionDraft, actions: ReadonlyArray<SimulationAction>): WorkbenchForm => {
        const { kind } = open.values
        const facts = {
            codePrefix: view?.settings.values.codePrefix ?? "",
            kind: typeof kind === "string" ? kind : "",
        }
        const fields = open.fields
            .filter((each) => each.field.source !== PROFILES_SOURCE)
            .map((each) => words.fieldOf(open.action, each, facts))
        const isVerdictHere = said?.actionId === open.action.id && said.webhookUrl === webhookUrl
        return {
            actions: actions.map((each) => ({ id: each.id, label: words.labelOf(each) })),
            actionId: open.action.id,
            person: personOf(form, open, words.roleOf(open.action)),
            rows: inRows(fields),
            sendLabel: words.labelOf(open.action),
            outcome: isVerdictHere ? said.outcome : null,
        }
    }
    const slotOf = (): DataSlot<WorkbenchForm> => {
        if (draft !== undefined && form.actions !== undefined) return { items: formOf(draft, form.actions) }
        if (form.isFailed) return { isError: true }
        return form.actions?.length === 0 ? { isEmpty: true } : { isLoading: true }
    }
    const send = async (open: ActionDraft): Promise<boolean> => {
        const { action, body } = open
        const label = words.labelOf(action)
        const outcome = await write({
            vendor,
            run: () => {
                setSaid(null)
                return post.trigger({ path: action.path, body })
            },
            failed: t("failed", { action: label }),
        })
        if (outcome === undefined) {
            reload()
            return false
        }
        const toSay = outcomeOf({ vendor, actionId: action.id, body, outcome, state: view?.state, webhookUrl })
        setSaid({ actionId: action.id, outcome: toSay, webhookUrl })
        const newest = ((await refresh()) ?? view)?.deliveries.at(-1)
        setSilentAfter(vendor, outcome.deliveryIds.length > 0 ? undefined : newest?.id)
        return true
    }
    const sendAndTell = async (): Promise<boolean> => {
        if (draft === undefined) return false
        if (draft.isAccepted) return send(draft)
        form.showProblems()
        return false
    }
    return {
        slot: slotOf(),
        isPending: post.isMutating,
        choose: form.choose,
        change: (name, value) => form.change(name, value === NOTHING_CHOSEN ? "" : value),
        changePicture: (name, file) => void asDataUrl(file).then((url) => form.change(name, url)),
        changePerson: form.changePerson,
        send: () => void sendAndTell(),
        sendAndTell,
        reload: () => {
            form.reload()
            reload()
        },
    }
}
