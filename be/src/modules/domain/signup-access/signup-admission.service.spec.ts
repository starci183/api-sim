import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import type { GoogleProfile } from "@modules/integrations/passport"
import { SignupAccessError } from "./errors/signup-access.error"
import { SIGNUP_ACCESS_RULES } from "./signup-access.decorators"
import type { SignupAccessRules } from "./signup-access.contracts"
import { SignupAdmissionService } from "./signup-admission.service"

const profileOf = (email: string | null): GoogleProfile => ({
    subject: "g-1",
    email,
    emailVerified: true,
    name: null,
    picture: null,
})

const build = async (allowlist: Array<string> | null): Promise<SignupAdmissionService> => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            SignupAdmissionService,
            { provide: SIGNUP_ACCESS_RULES, useValue: mock<SignupAccessRules>({ allowlist }) },
        ],
    }).compile()
    return moduleRef.get(SignupAdmissionService)
}

describe("SignupAdmissionService", () => {
    it("lets a listed address in, and refuses another", async () => {
        const admission = await build(["ann@example.test"])

        expect(() => admission.admit(profileOf("Ann@example.test"))).not.toThrow()
        expect(() => admission.admit(profileOf("bo@example.test"))).toThrow(SignupAccessError)
    })

    it("lets every address in while sign-up is open, and leaves a profile without one to identity", async () => {
        const open = await build(null)
        const listed = await build(["ann@example.test"])

        expect(() => open.admit(profileOf("bo@example.test"))).not.toThrow()
        expect(() => listed.admit(profileOf(null))).not.toThrow()
    })
})
