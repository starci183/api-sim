import { metaComments, metaReplies, metaSays, metaTakes, type MetaPlace } from "@modules/domain/meta"
import type { ScenarioPayment, ScenarioStepAcross, ScenarioWords } from "@modules/domain/scenarios"
import { sepayTakes, type SepayPlace } from "@modules/domain/sepay"
import { zaloReplies, zaloSays, zaloTakes, type ZaloPlace } from "@modules/domain/zalo"
import { paysAsTold } from "./cross-vendor-scenario.policy"
import { CROSS_VENDOR_SCENARIO_WORDS } from "./messages/cross-vendor-scenario.messages"

/** A line of a story: the title of its step and the words written in it. */
export interface TitledLine {
    /** What the step is called in the list of steps. */
    readonly title: ScenarioWords
    /** What is written in it. */
    readonly words: string
}

/** The customer writes on Zalo, the app takes it and answers. */
export const zaloTurn = (asked: TitledLine, answered: TitledLine): Array<ScenarioStepAcross<ZaloPlace>> => [
    { ...zaloSays(asked.title, asked.words), at: "zalo" },
    { ...zaloTakes(CROSS_VENDOR_SCENARIO_WORDS.takes), at: "zalo" },
    { ...zaloReplies(answered.title, answered.words), at: "zalo" },
]

/** What a buyer and the app say between a public comment and the order. */
export interface MetaEnquiry {
    /** The public comment that opens the talk. */
    readonly asked: TitledLine
    /** What the step is called in which the app learns of the comment. */
    readonly learnt: ScenarioWords
    /** The private answer of the app. */
    readonly quoted: TitledLine
    /** The message by which the customer orders. */
    readonly ordered: TitledLine
}

/** The customer asks in a comment, the app writes privately, and the customer orders in Messenger. */
export const metaEnquiry = ({ asked, learnt, quoted, ordered }: MetaEnquiry): Array<ScenarioStepAcross<MetaPlace>> => [
    { wait: 1500, at: "meta" },
    { ...metaComments(asked.title, asked.words), at: "meta" },
    { ...metaTakes(learnt), at: "meta" },
    { ...metaReplies(quoted.title, "messenger", quoted.words), at: "meta" },
    { wait: 2500, at: "meta" },
    { ...metaSays(ordered.title, "messenger", ordered.words), at: "meta" },
    { ...metaTakes(CROSS_VENDOR_SCENARIO_WORDS.takes), at: "meta" },
]

/** After a moment the customer transfers what the app asked for, and the app learns of it. */
export const paidTransfer = (
    at: "zalo" | "meta",
    otherwise: ScenarioPayment,
): [ScenarioStepAcross<MetaPlace | ZaloPlace>, ScenarioStepAcross<SepayPlace>, ScenarioStepAcross<SepayPlace>] => [
    at === "meta" ? { wait: 3500, at: "meta" } : { wait: 3500, at: "zalo" },
    paysAsTold(CROSS_VENDOR_SCENARIO_WORDS.pays, otherwise),
    { ...sepayTakes(CROSS_VENDOR_SCENARIO_WORDS.learnsPaid), at: "sepay" },
]
