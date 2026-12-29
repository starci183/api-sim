import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import { SignInOptionsService } from "./sign-in-options.service"
import type { SignupAccessRules } from "./signup-access.contracts"
import { SIGNUP_ACCESS_RULES } from "./signup-access.decorators"

const build = async (given: SignupAccessRules) => {
    const rules = mock<SignupAccessRules>(given)
    const moduleRef = await Test.createTestingModule({
        providers: [SignInOptionsService, { provide: SIGNUP_ACCESS_RULES, useValue: rules }],
    }).compile()
    return moduleRef.get(SignInOptionsService)
}

describe("SignInOptionsService.read", () => {
    it.each([
        { allowlist: null, configured: true, google: true, signup: "open" },
        { allowlist: null, configured: false, google: false, signup: "open" },
        { allowlist: ["a@example.test"], configured: true, google: true, signup: "allowlist" },
        { allowlist: [], configured: true, google: false, signup: "closed" },
    ])(
        "answers $signup sign-up and google $google, and nothing else",
        async ({ allowlist, configured, google, signup }) => {
            const options = await build({ allowlist, google: configured })

            await expect(options.read()).resolves.toEqual({ google, signup })
        },
    )
})
