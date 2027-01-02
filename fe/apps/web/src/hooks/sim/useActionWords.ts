"use client"

import { useTranslations } from "next-intl"
import { megabytesOf, PROFILES_SOURCE } from "@/modules/action-form"
import type { VendorId } from "@/modules/config"
import type {
    SimulationAction,
    SimulationProfile,
    WorkbenchChoice,
    WorkbenchField,
    WorkbenchFieldLook,
} from "@/modules/types"
import { NOTHING_CHOSEN } from "./sim.shared"
import { useActionChoices } from "./useActionChoices"
import type { ActionFieldState } from "./useActionForm"
import { useActionText } from "./useActionText"

/** The words of the actions. One without words shows its id, and its fields the names of its schema. */
export interface ActionWords {
    readonly labelOf: (action: SimulationAction) => string
    /** What the person is in this action, or an empty string. */
    readonly roleOf: (action: SimulationAction) => string
    readonly fieldOf: (action: SimulationAction, state: ActionFieldState, form: ActionFormFacts) => WorkbenchField
}

/** What the words of a field depend on besides the field. */
export interface ActionFormFacts {
    /** The payment code's prefix of SePay's settings, or an empty string. */
    readonly codePrefix: string
    /** The chosen kind of message, or an empty string: a sticker's text is an id. */
    readonly kind: string
}

/** The most choices that stand side by side. */
const MOST_RADIOS = 5
const MOST_SEGMENTS = 3
/** The longest word that still counts as short in a row of segments. */
const LONGEST_SEGMENT = 16

const lookOfChoices = (choices: ReadonlyArray<WorkbenchChoice>): WorkbenchFieldLook => {
    if (choices.length > MOST_RADIOS) return "select"
    const isShort = choices.every((each) => each.label.length <= LONGEST_SEGMENT)
    return isShort && choices.length <= MOST_SEGMENTS ? "segments" : "radios"
}

const lookOf = (state: ActionFieldState, choices: ReadonlyArray<WorkbenchChoice>): WorkbenchFieldLook => {
    const { kind } = state.field
    if (kind === "source") return "select"
    if (kind === "sources") return "ticks"
    if (kind === "choice") return lookOfChoices(choices)
    if (kind === "switch") return choices.length === 0 ? "switch" : lookOfChoices(choices)
    return kind === "moment" ? "text" : kind
}

/** The words of one vendor's actions and of everything their fields can name. */
export const useActionWords = (
    vendor: VendorId,
    profiles: ReadonlyArray<SimulationProfile> | undefined,
): ActionWords => {
    const t = useTranslations("workbench")
    const wordOf = useActionText()
    const choicesOf = useActionChoices(profiles)

    /** Why the list of a field is empty, or nothing while it has something to choose. */
    const lackWords = ({ field, problem }: ActionFieldState): string => {
        if (problem !== "nothingToChoose") return ""
        const path = `lacks.${vendor}.${field.source.replaceAll(".", "_")}`
        return t.has(path) ? t(path) : t("problems.nothingToChoose")
    }
    const problemWords = (state: ActionFieldState): string => {
        const { field, problem } = state
        if (problem === undefined || !state.isProblemShown) return ""
        if (problem === "nothingToChoose") return lackWords(state)
        return t(`problems.${problem}`, {
            minimum: field.minimum ?? 0,
            maximum: field.maximum ?? 0,
            maxLength: field.maxLength ?? 0,
            megabytes: megabytesOf(field.maxLength ?? 0),
        })
    }
    return {
        labelOf: (action) => (t.has(`actions.${action.id}.label`) ? t(`actions.${action.id}.label`) : action.id),
        roleOf: (action) => {
            const path = `actions.${vendor}.${action.id.slice(vendor.length + 1)}.role`
            return t.has(path) ? t(path) : ""
        },
        fieldOf: (action, state, { codePrefix, kind }) => {
            const { field, value } = state
            const choices = field.source === PROFILES_SOURCE ? [] : choicesOf(action, state)
            const isOpen = value === "" && choices[0]?.id === NOTHING_CHOSEN
            // the words of the field for this kind of message, else its own
            const say = (part: string): string =>
                wordOf(action, `${field.name}_${kind}.${part}`, { prefix: codePrefix }) ||
                wordOf(action, `${field.name}.${part}`, { prefix: codePrefix })
            const error = problemWords(state)
            const isOwnContent = field.name === "content" && codePrefix === ""
            return {
                name: field.name,
                look: lookOf(state, choices),
                label: say("label") || field.name,
                // an empty list says why before anybody acts, as a hint: it is an error only once the reader tried
                hint: (error === "" && lackWords(state)) || (isOwnContent ? "" : say("hint")),
                placeholder: say("placeholder"),
                value: isOpen ? NOTHING_CHOSEN : value,
                choices,
                error,
                minimum: field.minimum,
                maximum: field.maximum,
                maxLength: field.maxLength,
            }
        },
    }
}
