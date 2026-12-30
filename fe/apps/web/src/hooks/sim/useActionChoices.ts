"use client"

import { useFormatter, useTranslations } from "next-intl"
import type { ActionOption, SimulationAction, SimulationProfile, WorkbenchChoice } from "@/modules/types"
import { NOTHING_CHOSEN } from "./sim.shared"
import type { ActionFieldState } from "./useActionForm"
import { useActionText } from "./useActionText"

/** The choices of a field in the reader's words. */
export type ActionChoices = (action: SimulationAction, state: ActionFieldState) => ReadonlyArray<WorkbenchChoice>

/** What the fields of the actions can name, each by its own name or by whose it is. */
export const useActionChoices = (profiles: ReadonlyArray<SimulationProfile> | undefined): ActionChoices => {
    const t = useTranslations("workbench")
    const format = useFormatter()
    const wordOf = useActionText()

    const timeOf = (at: string): string =>
        format.dateTime(new Date(at), { hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    const personOf = (profileId: string): string => profiles?.find((each) => each.id === profileId)?.name ?? ""

    /** How a thing is called, by the list it is taken from; a list that is not here calls it by its own name. */
    const labels: Readonly<Record<string, (option: ActionOption) => string>> = {
        signInRequests: (option) =>
            option.at === "" ? option.name : t("options.openedAt", { time: timeOf(option.at) }),
        calendars: (option) =>
            option.item.primary === true ? t("options.mainCalendar", { name: option.value }) : option.name,
        "grants.profileId": (option) => personOf(option.value) || option.name,
        bookings: (option) => [option.name, personOf(option.profileId)].filter((each) => each !== "").join(", "),
        conversations: (option) => {
            const platform = option.item.platform === "instagram" ? "Instagram" : "Messenger"
            return `${personOf(option.profileId) || option.name}, ${platform}`
        },
        "bots.chats.messages": (option) => {
            const says = option.name === option.value ? t("options.picture") : option.name
            return t("options.said", { person: personOf(option.profileId) || t("options.bot"), text: says })
        },
        // a card that asks for the customer's details is known by its own title, and by when it came
        "conversations.messages": (option) => t("options.asked", { title: option.name, time: timeOf(option.at) }),
        "bots.chats.messages.buttons": (option) =>
            t("options.button", { text: option.name, message: option.value.split(".", 1)[0] ?? "" }),
    }
    const optionLabelOf = (source: string, option: ActionOption): string => labels[source]?.(option) ?? option.name

    return (action, { field, options }) => {
        const open = wordOf(action, `${field.name}.none`)
        const nothing = open === "" || field.isRequired ? [] : [{ id: NOTHING_CHOSEN, label: open }]
        if (field.kind === "source" || field.kind === "sources") {
            const things = options.map((each) => ({ id: each.value, label: optionLabelOf(field.source, each) }))
            return things.length === 0 ? [] : [...nothing, ...things]
        }
        const values = field.kind === "switch" ? ["true", "false"] : field.choices
        const named = values.map((id) => ({ id, label: wordOf(action, `${field.name}.choices.${id}`) }))
        // a switch without words for its two sides stays a switch; a choice without words shows its value
        if (field.kind === "switch") return named.every((each) => each.label !== "") ? named : []
        return [...nothing, ...named.map((each) => ({ id: each.id, label: each.label === "" ? each.id : each.label }))]
    }
}
