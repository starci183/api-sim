"use client"

import { useState } from "react"
import { useGetSimActionsSwr, useGetSimClockSwr } from "@/hooks/swr"
import {
    bodyOf,
    changedValues,
    fieldsOf,
    firstValues,
    optionsOf,
    problemOf,
    settledValues,
    shownFields,
    type ActionStart,
} from "@/modules/action-form"
import { useDeskPickStore } from "@/hooks/zustand/desk-pick"
import type { VendorId } from "@/modules/config"
import type {
    SchemaField,
    ActionOption,
    ActionProblem,
    ActionValue,
    ActionValues,
    SimulationAction,
    SimulationActionBody,
    SimulationProfile,
} from "@/modules/types"
import { useCurrentProfile } from "./useCurrentProfile"
import { useProfiles } from "./useProfiles"
import { useSimulatedNow } from "./useSimulatedNow"
import { useVendorView } from "./useVendorView"

/** One field on screen with what it can name and why it is not accepted. */
export interface ActionFieldState {
    readonly field: SchemaField
    readonly value: ActionValue
    readonly options: ReadonlyArray<ActionOption>
    /** Known from the start; the screen says it once the field was changed or a send was tried. */
    readonly problem: ActionProblem | undefined
    readonly isProblemShown: boolean
}

/** The chosen action while it is filled in. */
export interface ActionDraft {
    readonly action: SimulationAction
    readonly fields: ReadonlyArray<ActionFieldState>
    readonly values: ActionValues
    readonly body: SimulationActionBody
    readonly isAccepted: boolean
}

/** The actions of a vendor and the form of the chosen one. */
export interface ActionFormState {
    /** Nothing until they are read. */
    readonly actions: ReadonlyArray<SimulationAction> | undefined
    /** Nothing until the actions, the vendor and the people are read. */
    readonly draft: ActionDraft | undefined
    readonly profiles: ReadonlyArray<SimulationProfile> | undefined
    readonly profile: SimulationProfile | undefined
    readonly isFailed: boolean
    readonly choose: (actionId: string) => void
    readonly change: (name: string, value: ActionValue) => void
    /** Plays another person from here on, in this form and in the tool. */
    readonly changePerson: (profileId: string) => void
    readonly showProblems: () => void
    readonly reload: () => void
}

/** An action that answers a page the app opened waits for the app, so the form never opens on it. */
const isAnswer = (action: SimulationAction): boolean => action.id.endsWith(".sign-in")

/** What was typed and tried, by action; an action that is not here opens as the vendor's data has it. */
interface Typed {
    readonly values: Readonly<Record<string, ActionValues>>
    readonly changed: ReadonlyArray<string>
}

const UNTOUCHED: Typed = { values: {}, changed: [] }

/** What the form opens with: its first values, with what a row of a desk filled in over them. */
const openingValues = (action: SimulationAction, start: ActionStart, filled: Readonly<Record<string, string>>) => {
    const fields = fieldsOf(action)
    return Object.entries(filled).reduce(
        (values, [name, value]) => changedValues(fields, values, { name, value }, start),
        firstValues(action, fields, start),
    )
}

const draftOf = (
    action: SimulationAction,
    typed: Typed,
    start: ActionStart,
    filled: Readonly<Record<string, string>>,
): ActionDraft => {
    const fields = fieldsOf(action)
    const values = settledValues(fields, typed.values[action.id] ?? openingValues(action, start, filled), start)
    const isTried = typed.changed.includes(action.id)
    const shown = shownFields(fields, values).map((field) => {
        const options = optionsOf(field, fields, values, start)
        return {
            field,
            value: values[field.name] ?? "",
            options,
            problem: problemOf(field, values, options),
            isProblemShown: isTried || typed.changed.includes(`${action.id}.${field.name}`),
        }
    })
    return {
        action,
        fields: shown,
        values,
        body: bodyOf(fields, values),
        isAccepted: shown.every((each) => each.problem === undefined),
    }
}

/** The form of what a person does at one vendor, made from the action's schema and the vendor's data of this moment. */
export const useActionForm = (vendor: VendorId, only?: ReadonlyArray<string>): ActionFormState => {
    const list = useGetSimActionsSwr()
    const clock = useGetSimClockSwr()
    const moment = useSimulatedNow()
    const { view } = useVendorView(vendor)
    const people = useProfiles()
    const current = useCurrentProfile()
    const [chosenId, setChosenId] = useState("")
    const [typed, setTyped] = useState<Typed>(UNTOUCHED)

    const picked = useDeskPickStore((state) => (state.picked?.vendor === vendor ? state.picked : null))
    const [seenPick, setSeenPick] = useState(0)
    // a row of a desk asked for a job: the form turns to it and starts from the row, not from what was typed before
    if (picked !== null && picked.seq !== seenPick) {
        setSeenPick(picked.seq)
        setChosenId(picked.actionId)
        setTyped({
            values: Object.fromEntries(Object.entries(typed.values).filter(([id]) => id !== picked.actionId)),
            changed: typed.changed,
        })
    }

    // a short list offers its own actions and the one a row asked for, so it never opens on another of the vendor's
    const actions = list.data?.filter(
        (each) => each.vendor === vendor && (only === undefined || only.includes(each.id) || each.id === chosenId),
    )
    const action =
        actions?.find((each) => each.id === chosenId) ?? actions?.find((each) => !isAnswer(each)) ?? actions?.[0]
    const now = moment ?? (clock.error === undefined ? undefined : "")
    const start: ActionStart | undefined =
        view === undefined || people.profiles === undefined || now === undefined || !current.isReady
            ? undefined
            : { state: view.state, profiles: people.profiles, profileId: current.profile?.id ?? "", now }
    const filled = picked !== null && picked.actionId === action?.id ? picked.values : {}
    const draft = action === undefined || start === undefined ? undefined : draftOf(action, typed, start, filled)
    const change = (name: string, value: ActionValue): void => {
        if (draft === undefined || start === undefined) return
        const { id } = draft.action
        const values = changedValues(fieldsOf(draft.action), draft.values, { name, value }, start)
        setTyped({
            values: { ...typed.values, [id]: values },
            changed: [...new Set([...typed.changed, `${id}.${name}`])],
        })
    }
    return {
        actions,
        draft,
        profiles: people.profiles,
        profile: current.profile,
        isFailed: list.data === undefined && list.error !== undefined,
        choose: setChosenId,
        change,
        changePerson: (profileId) => {
            current.choose(profileId)
            if (draft?.fields.some((each) => each.field.name === "profileId") === true) change("profileId", profileId)
        },
        showProblems: () => {
            if (draft !== undefined) setTyped({ ...typed, changed: [...typed.changed, draft.action.id] })
        },
        reload: () => void list.mutate(),
    }
}
