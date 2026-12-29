import type { ScenarioStepAcross, ScenarioWords } from "@modules/domain/scenarios"
import type { SepayPlace } from "@modules/domain/sepay"
import { toldPayment, type ToldPayment } from "./told-payment.policy"

/** The customer transfers what the app told them to, or this much with this code when it told nothing. */
export const paysAsTold = (title: ScenarioWords, otherwise: ToldPayment): ScenarioStepAcross<SepayPlace> => ({
    at: "sepay",
    do: "transfers",
    title,
    input: ({ heard }) => ({ ...toldPayment(heard, otherwise) }),
})
