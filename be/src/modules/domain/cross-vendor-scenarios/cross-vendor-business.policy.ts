import type { MetaPlace } from "@modules/domain/meta"
import type { ScenarioPayment, ScenarioStepAcross, ScenarioWords } from "@modules/domain/scenarios"
import { sepayTakes, type SepayPlace } from "@modules/domain/sepay"
import { zaloReplies, zaloSays, zaloTakes, type ZaloPlace } from "@modules/domain/zalo"
import { paysAsTold } from "./cross-vendor-scenario.policy"
import { CROSS_VENDOR_SCENARIO_WORDS } from "./messages/cross-vendor-scenario.messages"

/** A line of a story: the title of its step and the words written in it. */
export interface TitledLine {
    readonly title: ScenarioWords
    readonly words: string
}

/** The customer writes on Zalo, the app takes it and answers. */
export const zaloTurn = (asked: TitledLine, answered: TitledLine): Array<ScenarioStepAcross<ZaloPlace>> => [
    { ...zaloSays(asked.title, asked.words), at: "zalo" },
    { ...zaloTakes(CROSS_VENDOR_SCENARIO_WORDS.takes), at: "zalo" },
    { ...zaloReplies(answered.title, answered.words), at: "zalo" },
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
