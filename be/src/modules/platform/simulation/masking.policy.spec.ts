import { Test } from "@nestjs/testing"
import { findSecrets, maskHeaders, maskText, maskValue } from "./masking.policy"

const MASKING_POLICY: unique symbol = Symbol("simulation.masking.policy")

/** The policy under test, resolved through a testing module. */
interface Subject {
    readonly findSecrets: typeof findSecrets
    readonly maskHeaders: typeof maskHeaders
    readonly maskText: typeof maskText
    readonly maskValue: typeof maskValue
}

const TOKEN = "tok_abcdefgh1234"

describe("masking", () => {
    let subject: Subject

    beforeEach(async () => {
        const moduleRef = await Test.createTestingModule({
            providers: [{ provide: MASKING_POLICY, useValue: { findSecrets, maskHeaders, maskText, maskValue } }],
        }).compile()
        subject = moduleRef.get<Subject>(MASKING_POLICY)
    })

    it("keeps the last four characters only", () => {
        expect(subject.maskValue(TOKEN)).toBe("****1234")
        expect(subject.maskValue("abc")).toBe("****")
    })

    it.each([
        [`access_token=${TOKEN}&x=1`, "access_token=****1234&x=1"],
        [`{"client_secret":"${TOKEN}"}`, '{"client_secret":"****1234"}'],
        [`/cb?refresh_token=${TOKEN}`, "/cb?refresh_token=****1234"],
        [`code_verifier=${TOKEN}`, "code_verifier=****1234"],
        [
            `{"batch":"[{\\"url\\":\\"me?access_token=${TOKEN}\\"}]"}`,
            '{"batch":"[{\\"url\\":\\"me?access_token=****1234\\"}]"}',
        ],
        [`name="app_secret"\r\n\r\n${TOKEN}\r\n`, 'name="app_secret"\r\n\r\n****1234\r\n'],
    ])("finds and masks the secret in %s", (text, expected) => {
        expect(subject.maskText(text, subject.findSecrets([], [text]))).toBe(expected)
    })

    it("masks credential headers and remembers their value for other places", () => {
        const headers = { authorization: `Bearer ${TOKEN}`, access_token: TOKEN, "content-type": "text/plain" }

        const secrets = subject.findSecrets([headers], [])

        expect(subject.maskHeaders(headers, secrets)).toEqual({
            authorization: "Bearer ****1234",
            access_token: "****1234",
            "content-type": "text/plain",
        })
        expect(subject.maskText(`you sent ${TOKEN}`, secrets)).toBe("you sent ****1234")
    })

    it("masks a known setting secret that no key announces, as in a signed text", () => {
        expect(subject.maskText(`1001body1700${TOKEN}`, [TOKEN])).toBe("1001body1700****1234")
    })
})
