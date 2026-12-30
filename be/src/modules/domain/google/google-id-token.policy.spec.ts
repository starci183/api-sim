import { Test } from "@nestjs/testing"
import { createHmac } from "node:crypto"
import { mock } from "@starci/jest-preset"
import type { SimulationContext } from "@modules/platform/simulation-vendor"
import type { GoogleState } from "./google.contracts"
import { googleSubject } from "./google-secret.policy"
import { googleClaims, googleIdToken } from "./google-id-token.policy"

const SUBJECT: unique symbol = Symbol("google.id.token.policy")

/** The functions under test. */
interface Subject {
    readonly googleClaims: typeof googleClaims
    readonly googleIdToken: typeof googleIdToken
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { googleClaims, googleIdToken } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const NOW = "2026-01-15T03:00:00.000Z"
const AN = {
    id: "p-an",
    name: "Nguyen Thi An",
    email: "an@example.test",
    phone: "84900000001",
    color: "teal",
}

const contextOf = () => {
    const settings = { webhookUrl: "", values: { clientId: "app-1", clientSecret: "s3cret" } }
    const context = mock<SimulationContext<GoogleState>>({ settings })
    context.now.mockReturnValue(new Date(NOW))
    return context
}

/** The JSON a token part holds. */
const decoded = (part = ""): Promise<unknown> => new Response(Buffer.from(part, "base64url")).json()

describe("the id_token", () => {
    it("gives only the claims the scopes allow, by short or long name", async () => {
        const subject = await build()
        const sub = googleSubject("p-an")
        const api = "https://www.googleapis.com/auth/userinfo."
        const email = { email: "an@example.test", email_verified: true }
        const profile = { name: "Nguyen Thi An", given_name: "An", family_name: "Nguyen Thi" }

        expect(subject.googleClaims(AN, ["openid"])).toEqual({ sub })
        expect(subject.googleClaims(AN, ["email"])).toEqual({ sub, ...email })
        expect(subject.googleClaims(AN, [`${api}profile`])).toEqual({ sub, ...profile })
        expect(subject.googleClaims(AN, [`${api}email`, "profile"])).toEqual({ sub, ...email, ...profile })
    })

    it("signs an hour-long token with the client secret, carrying the nonce the code holds", async () => {
        const subject = await build()
        const nonce = Buffer.from("n-1").toString("base64url")

        const [head, claims, signature] = subject
            .googleIdToken(contextOf(), AN, ["openid"], `4/0sim_abc.${nonce}`)
            .split(".")

        await expect(decoded(head)).resolves.toEqual({ alg: "HS256", typ: "JWT" })
        await expect(decoded(claims)).resolves.toEqual({
            iss: "https://accounts.google.com",
            azp: "app-1",
            aud: "app-1",
            sub: googleSubject("p-an"),
            nonce: "n-1",
            iat: 1768446000,
            exp: 1768449600,
        })
        expect(signature).toBe(createHmac("sha256", "s3cret").update(`${head}.${claims}`).digest("base64url"))
    })

    it("leaves the nonce out when the app sent none", async () => {
        const subject = await build()
        const [, claims] = subject.googleIdToken(contextOf(), AN, ["openid"], "4/0sim_abc").split(".")
        await expect(decoded(claims)).resolves.not.toHaveProperty("nonce")
    })
})
