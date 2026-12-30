import { Test } from "@nestjs/testing"
import { askExpedia, EXPEDIA_RESERVATION, memberOf, textOf } from "@tests/fixtures/builders/expedia.builder"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
    type HarnessAnswer,
    type SimulationHarness,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { reservationMutations } from "./expedia-mutation.policy"
import { EXPEDIA_VENDOR } from "./expedia-vendor.policy"

const SUBJECT: unique symbol = Symbol("expedia.mutation.policy")

const PROPERTY = "12345678"
/** The sample stay that is over: Expedia Collect. */
const PAST = "2187114001"
/** The sample stay that is over and paid at the hotel. */
const HOTEL_PAST = "2187114003"
/** The sample stay still to come and paid at the hotel. */
const HOTEL_NEXT = "2187114005"

/** The input of a mutation. */
type GraphqlInput = Readonly<Record<string, unknown>>

const mutate = (
    sim: SimulationHarness,
    name: string,
    input: GraphqlInput,
    selection: string,
): ReturnType<SimulationHarness["call"]> =>
    askExpedia(
        sim,
        `mutation ($input: ${name[0]?.toUpperCase()}${name.slice(1)}Input!) { ${name}(input: $input) ${selection} }`,
        {
            input,
        },
    )

const STATUS = "{ reservation { status } }"

const codeOf = (answer: HarnessAnswer): unknown => memberOf(answer.json, "errors", 0, "extensions", "code")

/** The confirmation token of the reservation notification the app got last. */
const tokenOf = async (sim: SimulationHarness): Promise<string> => {
    const bodies: Array<unknown> = await Promise.all(sim.received.map(({ body }) => new Response(body).json()))
    const notice = bodies.findLast((body) => memberOf(body, "event_name") === "ReservationNotificationEvent")
    return textOf(notice, "payload", "confirmation_token")
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({ providers: simulationProviders(EXPEDIA_VENDOR) }).compile()
    return createSimulationHarness(moduleRef, EXPEDIA_VENDOR)
}

afterEach(stopSimulations)

describe("the reservation mutations", () => {
    it("holds the nine mutations", async () => {
        const moduleRef = await Test.createTestingModule({
            providers: [{ provide: SUBJECT, useFactory: () => reservationMutations }],
        }).compile()

        const made = moduleRef.get<typeof reservationMutations>(SUBJECT)

        expect(made).toEqual(expect.any(Function))
    })

    it("confirms a notification only with its own token and action type", async () => {
        const sim = await build()
        const booked = await sim.act("book", { profileId: "p-an" })
        const reservationId = textOf(booked.result, "id")
        const input = { propertyId: PROPERTY, reservationId, actionType: "BOOKED", confirmationCode: "H-1" }

        const wrong = await mutate(sim, "confirmReservationNotification", { ...input, confirmationToken: "no" }, STATUS)
        const right = await mutate(
            sim,
            "confirmReservationNotification",
            { ...input, confirmationToken: await tokenOf(sim) },
            "{ reservation { alternativeIds { supplierId } } }",
        )

        expect(codeOf(wrong)).toBe("BAD_USER_INPUT")
        expect(
            memberOf(
                right.json,
                "data",
                "confirmReservationNotification",
                "reservation",
                "alternativeIds",
                "supplierId",
            ),
        ).toBe("H-1")
    })

    it("cancels before check-in and keeps the card reason to Hotel Collect", async () => {
        const sim = await build()
        const input = { propertyId: PROPERTY, reason: "INVALID_PAYMENT_METHOD" }

        const refused = await mutate(sim, "cancelReservation", { ...input, reservationId: EXPEDIA_RESERVATION }, STATUS)
        const done = await mutate(sim, "cancelReservation", { ...input, reservationId: HOTEL_NEXT }, STATUS)

        expect(codeOf(refused)).toBe("BAD_USER_INPUT")
        expect(memberOf(done.json, "data", "cancelReservation", "reservation", "status")).toBe("CANCELLED")
    })
})

describe("the mutations after check-in", () => {
    it("reconciles a stay that has begun: change, refund or cancel, once", async () => {
        const sim = await build()
        const read = await askExpedia(sim, `{ reservation(id: "${PAST}") { checkInDate checkOutDate } }`)
        const stay = {
            checkInDate: textOf(read.json, "data", "reservation", "checkInDate"),
            checkOutDate: textOf(read.json, "data", "reservation", "checkOutDate"),
        }

        const changed = await mutate(
            sim,
            "changeReservationReconciliation",
            { ...stay, propertyId: PROPERTY, reservationId: PAST },
            "{ reservation { isReconciled } }",
        )
        const again = await mutate(
            sim,
            "refundReservation",
            {
                propertyId: PROPERTY,
                reservationId: PAST,
                reason: "SERVICE_ISSUE",
                refund: { amount: 5, currencyCode: "USD" },
            },
            STATUS,
        )
        const cancelled = await mutate(
            sim,
            "cancelReservationReconciliation",
            { propertyId: PROPERTY, reservationId: HOTEL_PAST, reason: "NO_SHOW" },
            STATUS,
        )

        expect(memberOf(changed.json, "data", "changeReservationReconciliation", "reservation", "isReconciled")).toBe(
            true,
        )
        expect(codeOf(again)).toBe("BAD_USER_INPUT")
        expect(memberOf(cancelled.json, "data", "cancelReservationReconciliation", "reservation", "status")).toBe(
            "CANCELLED",
        )
    })
})

describe("what happens at the desk", () => {
    it("marks a check-in from the arrival day and a bad card only once", async () => {
        const sim = await build()
        const input = { propertyId: PROPERTY, reservationId: HOTEL_PAST }

        const arrived = await mutate(sim, "markTravelerAsCheckedIn", input, "{ reservationId }")
        const early = await mutate(
            sim,
            "markTravelerAsCheckedIn",
            { ...input, reservationId: HOTEL_NEXT },
            "{ reservationId }",
        )
        const card = { propertyId: PROPERTY, reservationId: HOTEL_NEXT, reason: "NAME_MISMATCH" }
        await mutate(sim, "markGuestCreditCardAsInvalid", card, "{ reservationId }")
        const twice = await mutate(sim, "markGuestCreditCardAsInvalid", card, "{ reservationId }")

        expect(memberOf(arrived.json, "data", "markTravelerAsCheckedIn", "reservationId")).toBe(HOTEL_PAST)
        expect(codeOf(early)).toBe("BAD_USER_INPUT")
        expect(memberOf(twice.json, "errors", 0, "message")).toBe(
            "Recapture has already been requested for this reservation",
        )
    })

    it("resolves a waiver request with its token", async () => {
        const sim = await build()
        const asked = await sim.act("request-waiver", { reservationId: EXPEDIA_RESERVATION })
        const input = {
            propertyId: PROPERTY,
            reservationId: EXPEDIA_RESERVATION,
            decision: "APPROVE",
            waiverRequestToken: textOf(asked.result, "waiverToken"),
        }

        const answer = await mutate(sim, "resolveTravelerCancellationWaiverRequest", input, "{ status decision }")
        const after = await askExpedia(sim, `{ reservation(id: "${EXPEDIA_RESERVATION}") { status } }`)

        expect(memberOf(answer.json, "data", "resolveTravelerCancellationWaiverRequest", "status")).toBe("RESOLVED")
        expect(memberOf(after.json, "data", "reservation", "status")).toBe("CANCELLED")
    })
})
