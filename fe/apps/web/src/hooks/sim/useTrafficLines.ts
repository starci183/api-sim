"use client"

import { useFormatter, useTranslations } from "next-intl"
import { useBankStore } from "@/hooks/zustand/bank"
import { personToneOf, VENDORS, type VendorId } from "@/modules/config"
import { logLineHref } from "@/modules/routes"
import { retriesRemaining } from "@/modules/simulation"
import type {
    LogDetailView,
    SimulationDelivery,
    SimulationProfile,
    TrafficChosen,
    TrafficFailure,
    TrafficRow,
} from "@/modules/types"
import { factsOf } from "@/modules/webhook-text"
import { isSample } from "./useCallNames"
import { useLogDetail } from "./useLogDetail"
import { useLogWords, type LogWords } from "./useLogWords"
import type { LoggedCall } from "./useSimulationLog"
import type { NamedWebhook, WebhookName } from "./useWebhookWords"

/** What is known of a transfer this browser's bank made. */
export interface PaidTransfer {
    readonly amount: number
    readonly content: string
}

/** The words and the reads a line of the traffic is put together with. */
interface TrafficKit {
    readonly t: ReturnType<typeof useTranslations<"workbench">>
    readonly format: ReturnType<typeof useFormatter>
    readonly words: LogWords
    readonly nameOf: (webhook: NamedWebhook) => WebhookName
    readonly titleOf: (call: LoggedCall) => string
    readonly detailOf: (call: LoggedCall) => LogDetailView
    readonly profiles: ReadonlyArray<SimulationProfile> | undefined
    /** The transfers this browser's bank made, by the person who paid. */
    readonly sent: Readonly<Record<string, ReadonlyArray<PaidTransfer>>>
    /** The vendor a line is of, where its own word for it is not known. */
    readonly first: VendorId
    /** Lines of several vendors stand together. */
    readonly isMixed: boolean
}

const vendorOf = (kit: TrafficKit, id: string): VendorId => kit.words.vendorIdOf(id) ?? kit.first

const companyOf = (kit: TrafficKit, id: string): string => VENDORS[vendorOf(kit, id)].company

const markOf = (kit: TrafficKit, id: string) => (kit.isMixed ? { vendor: vendorOf(kit, id) } : {})

/** A transfer made on the phone is known to this browser's bank alone, by its amount and its words. */
const payerOf = (kit: TrafficKit, { entry }: LoggedCall): string => {
    const facts = factsOf(entry.requestBody, entry.requestHeaders)
    const paid = Object.entries(kit.sent).find(([, lines]) =>
        lines.some((line) => String(line.amount) === facts.amount && line.content === facts.text),
    )
    return paid?.[0] ?? ""
}

const personOf = (kit: TrafficKit, call: LoggedCall): Pick<TrafficRow, "person"> => {
    if (call.entry.kind !== "webhook" || call.delivery === undefined) return {}
    const name = kit.nameOf({ delivery: call.delivery, entry: call.entry, isEarlier: false }).person
    const payer = name === "" && call.entry.vendor === "sepay" ? payerOf(kit, call) : ""
    const found = kit.profiles?.find((each) => (name === "" ? each.id === payer : each.name === name))
    return found === undefined ? {} : { person: { name: found.name, tone: personToneOf(found.color) } }
}

const answerOf = (kit: TrafficKit, { entry, delivery }: LoggedCall): string => {
    if (isSample(entry)) return kit.t("stage.sample")
    const status = String(entry.status ?? "")
    if (entry.status === null || (entry.failure !== null && entry.failure !== "status"))
        return kit.words.resultOf(entry, delivery).label
    return entry.kind === "webhook"
        ? kit.t("stage.answer.app", { status })
        : kit.t("stage.answer.vendor", { status, vendor: companyOf(kit, entry.vendor) })
}

/** One line of the list. */
const rowOf = (kit: TrafficKit, call: LoggedCall): TrafficRow => ({
    id: call.entry.id,
    ...markOf(kit, call.entry.vendor),
    ...personOf(kit, call),
    title: kit.titleOf(call),
    time: kit.words.times.exact(call.entry.at),
    answer: answerOf(kit, call),
    isFailure: !isSample(call.entry) && kit.words.isFailure(call.entry),
})

/** A webhook has its line in the log only once the app has answered; until then it stands here, where that line will. */
const sendingRowOf = (kit: TrafficKit, delivery: SimulationDelivery): TrafficRow => ({
    id: `sending-${delivery.id}`,
    ...markOf(kit, delivery.vendor),
    title: kit.nameOf({ delivery, entry: undefined, isEarlier: false }).title,
    time: "",
    answer: kit.t("stage.awaiting"),
    isFailure: false,
})

/** What is said over the list of a webhook the app failed. */
const brokenOf = (kit: TrafficKit, call: LoggedCall, delivery: SimulationDelivery): TrafficFailure => {
    const facts = factsOf(call.entry.requestBody, call.entry.requestHeaders)
    const answer = answerOf(kit, call)
    const company = companyOf(kit, call.entry.vendor)
    return {
        title:
            facts.amount === ""
                ? kit.t("stage.failure.about", { answer, event: kit.titleOf(call) })
                : kit.t("stage.failure.amount", { answer, amount: kit.format.number(Number(facts.amount)) }),
        description:
            delivery.nextAttemptAt === null
                ? kit.t("stage.failure.spent", { vendor: company })
                : kit.t("stage.failure.next", { vendor: company, time: kit.words.times.exact(delivery.nextAttemptAt) }),
        replayId: delivery.id,
    }
}

const noteOf = (kit: TrafficKit, { entry, delivery }: LoggedCall): string => {
    if (delivery === undefined || !kit.words.isFailure(entry) || delivery.nextAttemptAt === null) return ""
    const key = delivery.scheduleIsPublished ? "stage.triesLeft" : "stage.triesLeftGuess"
    return kit.t(key, { count: retriesRemaining(delivery), vendor: companyOf(kit, entry.vendor) })
}

/** What came back, then what was sent. */
const blocksOf = (kit: TrafficKit, { entry }: LoggedCall, detail: LogDetailView): TrafficChosen["blocks"] => {
    const company = companyOf(kit, entry.vendor)
    const isWebhook = entry.kind === "webhook"
    const target = `${entry.method} ${entry.target}`
    const sides = [
        {
            part: "response",
            block: "responseBody",
            title: isWebhook ? kit.t("stage.reply.app") : kit.t("stage.reply.vendor", { vendor: company }),
        },
        {
            part: "request",
            block: "requestBody",
            title: isWebhook
                ? kit.t("stage.sent.vendor", { vendor: company, target })
                : kit.t("stage.sent.app", { target }),
        },
    ]
    return sides.flatMap(({ part, block, title }) => {
        const found = detail.parts.find(({ id }) => id === part)?.blocks.find(({ id }) => id === block)
        return found === undefined ? [] : [{ ...found, title }]
    })
}

/** The line that is looked at; `failed` is the delivery the failure above already offers to send again. */
const chosenOf = (kit: TrafficKit, call: LoggedCall, failed: string): TrafficChosen => {
    const detail = kit.detailOf(call)
    return {
        title: kit.t("stage.chosenTitle", { answer: answerOf(kit, call), ms: call.entry.durationMs }),
        note: noteOf(kit, call),
        replayId: detail.replayId === failed ? "" : detail.replayId,
        href: logLineHref(vendorOf(kit, call.entry.vendor), call.entry.id),
        blocks: blocksOf(kit, call, detail),
    }
}

/** What the caller knows of the lines: whose they are and how they are named. */
export type TrafficSources = Pick<TrafficKit, "nameOf" | "titleOf" | "profiles" | "first" | "isMixed">

/** How one line, the failure over the lines and the line looked at are put into words. */
export interface TrafficLines {
    readonly rowOf: (call: LoggedCall) => TrafficRow
    readonly sendingRowOf: (delivery: SimulationDelivery) => TrafficRow
    readonly failureOf: (call: LoggedCall, delivery: SimulationDelivery) => TrafficFailure
    readonly chosenOf: (call: LoggedCall, failed: string) => TrafficChosen
}

/** Puts the lines of the traffic, the failure over them and the line looked at into the reader's words. */
export const useTrafficLines = (sources: TrafficSources): TrafficLines => {
    const t = useTranslations("workbench")
    const format = useFormatter()
    const words = useLogWords()
    const detailOf = useLogDetail()
    const sent = useBankStore((state) => state.sent)
    const kit: TrafficKit = { ...sources, t, format, words, detailOf, sent }
    return {
        rowOf: (call: LoggedCall) => rowOf(kit, call),
        sendingRowOf: (delivery: SimulationDelivery) => sendingRowOf(kit, delivery),
        failureOf: (call: LoggedCall, delivery: SimulationDelivery) => brokenOf(kit, call, delivery),
        chosenOf: (call: LoggedCall, failed: string) => chosenOf(kit, call, failed),
    }
}
