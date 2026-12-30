import type { ScenarioPayment, ScenarioStepAcross, ScenarioWords } from "@modules/domain/scenarios"
import type { SepayPlace } from "@modules/domain/sepay"
import { toldPayment } from "./told-payment.policy"

/** The customer transfers what the app told them to, or this much with this code when it told nothing. */
export const paysAsTold = (title: ScenarioWords, otherwise: ScenarioPayment): ScenarioStepAcross<SepayPlace> => ({
    at: "sepay",
    do: "transfers",
    title,
    payment: ({ heard }) => toldPayment(heard, otherwise),
    input: ({ heard }) => ({ ...toldPayment(heard, otherwise) }),
})
