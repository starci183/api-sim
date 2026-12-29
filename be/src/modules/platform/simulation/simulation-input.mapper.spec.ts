import { Test } from "@nestjs/testing"
import { SIMULATION_ERROR_KINDS, SimulationError, SimulationErrorCode } from "./errors/simulation.error"
import { simulationInputError } from "./simulation-input.mapper"

const SUBJECT: unique symbol = Symbol("simulation.input.mapper")

/** The function under test. */
interface Subject {
    readonly simulationInputError: typeof simulationInputError
}

/** The function of the mapper, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { simulationInputError } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("simulationInputError", () => {
    it("is the invalid-input error carrying the sentence", async () => {
        const subject = await build()

        const error = subject.simulationInputError("Send a name.")

        expect(error).toBeInstanceOf(SimulationError)
        expect(error).toMatchObject({ code: SimulationErrorCode.InputInvalid, params: { message: "Send a name." } })
        expect(SIMULATION_ERROR_KINDS[error.code]).toBe("invalid")
    })
})
