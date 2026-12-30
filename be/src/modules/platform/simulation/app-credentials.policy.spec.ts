import { Test } from "@nestjs/testing"
import { appCredentialSettings } from "./app-credentials.policy"

const SUBJECT: unique symbol = Symbol("simulation.app-credentials.policy")

/** The function under test. */
interface Subject {
    readonly appCredentialSettings: typeof appCredentialSettings
}

/** The function of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { appCredentialSettings } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the two credential settings", () => {
    it("shows the id as text of 16 hex characters and masks a secret of 32", async () => {
        const subject = await build()

        const fields = subject.appCredentialSettings(
            { key: "clientId", prefix: "id_" },
            { key: "clientSecret", prefix: "secret_" },
        )

        expect(fields).toEqual([
            { key: "clientId", kind: "text", identity: true, initial: { prefix: "id_", hex: 16 } },
            { key: "clientSecret", kind: "secret", initial: { prefix: "secret_", hex: 32 } },
        ])
    })
})
