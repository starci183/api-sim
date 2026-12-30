import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import type { GoogleProfile } from "@modules/integrations/passport"
import { IdentityAdmittingAuthenticatorService } from "./admitting-authenticator.service"
import { IdentityAuthenticatorService } from "./authenticator.service"
import { IdentityError, IdentityErrorCode } from "./errors/identity.error"
import { EXTERNAL_ADMISSION, type ExternalAdmission } from "./external-admission.port"

const SUBJECT = { userId: "u-1", email: "ann@example.test" }
const PROFILE: GoogleProfile = {
    subject: "g-1",
    email: "ann@example.test",
    emailVerified: true,
    name: "Ann",
    picture: null,
}

const build = async () => {
    const authenticator = mock<IdentityAuthenticatorService>()
    authenticator.verifyPassword.mockResolvedValue(SUBJECT)
    authenticator.signInWithGoogle.mockResolvedValue(SUBJECT)
    authenticator.signInWithProvider.mockResolvedValue(SUBJECT)
    const admission = mock<ExternalAdmission>()
    const moduleRef = await Test.createTestingModule({
        providers: [
            IdentityAdmittingAuthenticatorService,
            { provide: IdentityAuthenticatorService, useValue: authenticator },
            { provide: EXTERNAL_ADMISSION, useValue: admission },
        ],
    }).compile()
    return { subject: moduleRef.get(IdentityAdmittingAuthenticatorService), authenticator, admission }
}

describe("IdentityAdmittingAuthenticatorService", () => {
    it("asks the admission of every external sign-in, and lets an admitted one through", async () => {
        const { subject, authenticator, admission } = await build()
        const github = { ...PROFILE, provider: "github" }

        await expect(subject.signInWithGoogle(PROFILE)).resolves.toBe(SUBJECT)
        await expect(subject.signInWithProvider(github)).resolves.toBe(SUBJECT)

        expect(admission.admit.mock.calls).toEqual([[PROFILE], [github]])
        expect(authenticator.signInWithGoogle).toHaveBeenCalledWith(PROFILE)
        expect(authenticator.signInWithProvider).toHaveBeenCalledWith(github)
    })

    it("reaches no account for a refused address", async () => {
        const { subject, authenticator, admission } = await build()
        const refused = new IdentityError({ code: IdentityErrorCode.AccountDisabled })
        admission.admit.mockImplementation(() => {
            throw refused
        })

        await expect(subject.signInWithGoogle(PROFILE)).rejects.toBe(refused)
        await expect(subject.signInWithProvider({ ...PROFILE, provider: "github" })).rejects.toBe(refused)

        expect(authenticator.signInWithGoogle).not.toHaveBeenCalled()
        expect(authenticator.signInWithProvider).not.toHaveBeenCalled()
    })

    it("asks nothing of a sign-in by password", async () => {
        const { subject, admission } = await build()

        await expect(subject.verifyPassword("ann@example.test", "typed")).resolves.toBe(SUBJECT)

        expect(admission.admit).not.toHaveBeenCalled()
    })
})
