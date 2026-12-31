"use client"

import { useTranslations } from "next-intl"
import type { SimulationDelivery, SimulationLogEntry, SimulationProfile } from "@/modules/types"
import { factsOf, type WebhookFacts } from "@/modules/webhook-text"

/** What one webhook is called and what it is about. */
export interface WebhookName {
    readonly title: string
    /** Its type, or the channel of a notice that has none of its own. */
    readonly subject: string
    /** What a closed row says of it: the words of a transfer, else the subject. */
    readonly about: string
    /** The name of the person it is about; an empty string where the webhook names nobody. */
    readonly person: string
}

/** The webhook to name. */
export interface NamedWebhook {
    readonly delivery: SimulationDelivery
    readonly entry: SimulationLogEntry | undefined
    /** True for a row that stands apart from the person who sent it, which then names the person. */
    readonly isEarlier: boolean
}

/** The longest message a title repeats. */
const TITLE_LENGTH = 80

const shortened = (text: string): string => {
    const line = text.replaceAll(/\s+/g, " ").trim()
    return line.length > TITLE_LENGTH ? `${line.slice(0, TITLE_LENGTH)}…` : line
}

const listIn = (value: unknown, key: string): ReadonlyArray<ReadonlyMap<string, unknown>> => {
    if (typeof value !== "object" || value === null) return []
    const list: unknown = new Map<string, unknown>(Object.entries(value)).get(key)
    if (!Array.isArray(list)) return []
    return list.flatMap((each: unknown) =>
        typeof each === "object" && each !== null ? [new Map<string, unknown>(Object.entries(each))] : [],
    )
}

const textOf = (item: ReadonlyMap<string, unknown> | undefined, key: string): string => {
    const value = item?.get(key)
    return typeof value === "string" ? value : ""
}

/** The names behind the ids of a webhook, from the vendor's own data. */
const namesOf = (
    facts: WebhookFacts,
    state: unknown,
    profiles: ReadonlyArray<SimulationProfile> | undefined,
): Readonly<Record<"person" | "form" | "owner", string>> => {
    const nameOf = (profileId: string): string => profiles?.find((each) => each.id === profileId)?.name ?? ""
    const talk = listIn(state, "conversations").find((each) =>
        [textOf(each, "scopedId"), textOf(each, "userId")].includes(facts.personId),
    )
    return {
        person: nameOf(textOf(talk, "profileId")) || facts.personName,
        form: textOf(
            listIn(state, "leadForms").find((each) => each.get("id") === facts.formId),
            "name",
        ),
        owner: nameOf(
            textOf(
                listIn(state, "calendars").find((each) => each.get("id") === facts.calendarId),
                "profileId",
            ),
        ),
    }
}

/** The names a webhook may have its words under, the closest first: who wrote it is read from it, never from its type. */
const keysOf = (type: string, facts: WebhookFacts): ReadonlyArray<string> => {
    const event = [type, facts.change].filter((each) => each !== "").join("_")
    return [
        ...(facts.isByPage && facts.isReply ? [`${event}_page_reply`] : []),
        ...(facts.isByPage ? [`${event}_page`] : []),
        event,
        type,
    ]
}

/**
 * What the webhooks are called, each by the words of its own vendor. A type without words is called by its type.
 *
 * @param stateOf The data a vendor keeps, where the names behind the ids are found.
 */
export const useWebhookWords = (
    stateOf: (vendor: string) => unknown,
    profiles: ReadonlyArray<SimulationProfile> | undefined,
): ((webhook: NamedWebhook) => WebhookName) => {
    const t = useTranslations("workbench.events")
    const titleOf = ({ type, vendor }: SimulationDelivery, facts: WebhookFacts, isEarlier: boolean): string => {
        const names = namesOf(facts, stateOf(vendor), profiles)
        const keys = keysOf(type, facts).map((each) => `${vendor}.${each.replaceAll(".", "_")}`)
        const known = keys.find((each) => t.has(`${each}.title`))
        if (known === undefined) return type
        const values = {
            text: shortened(facts.text),
            amount: Number(facts.amount),
            person: names.person,
            form: names.form,
            owner: names.owner,
        }
        // the fullest sentence whose facts are all there
        const forms = [
            { key: "from", isReady: isEarlier && values.text !== "" && values.person !== "" },
            { key: "text", isReady: values.text !== "" },
            { key: "amount", isReady: facts.amount !== "" },
            { key: "form", isReady: values.form !== "" },
            { key: "owner", isReady: values.owner !== "" },
        ]
        const fullest = forms.find((each) => each.isReady && t.has(`${known}.${each.key}`))
        return t(`${known}.${fullest?.key ?? "title"}`, values)
    }
    return ({ delivery, entry, isEarlier }) => {
        const facts = factsOf(entry?.requestBody ?? "", entry?.requestHeaders ?? {})
        const subject = facts.channel === "" ? delivery.type : t("channel", { channel: shortened(facts.channel) })
        return {
            person: namesOf(facts, stateOf(delivery.vendor), profiles).person,
            title: titleOf(delivery, facts, isEarlier),
            subject,
            about: delivery.vendor === "sepay" && facts.text !== "" ? shortened(facts.text) : subject,
        }
    }
}
