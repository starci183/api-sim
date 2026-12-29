"use client"

import { useSession, useSignOut } from "@/hooks/auth"
import { PROFILE_COLORS, PROFILE_TONES } from "@/modules/config"
import { APP_ROUTES, navigation } from "@/modules/routes"
import type { SimulationProfile } from "@/modules/types"
import { useCurrentProfile } from "./useCurrentProfile"

/** The two colours of a person's initials. */
interface PersonTone {
    readonly soft: `var(--${string})`
    readonly ink: `var(--${string})`
}

/** The reader of the tool: the profile they play, the account they signed in with, and the way out. */
export interface Account {
    readonly isSignedIn: boolean
    /** The email of the real account; an empty string while it is unknown. */
    readonly email: string
    readonly profile: SimulationProfile | undefined
    /** The colours of the profile's initials. */
    readonly tone: PersonTone | undefined
    readonly signOut: () => void
}

/** Who uses the tool now, for every part of the frame that names them. */
export const useAccount = (): Account => {
    const router = navigation.useRouter()
    const { profile, signOut: forgetProfile } = useCurrentProfile()
    const { status, session } = useSession()
    const { signOut } = useSignOut()
    return {
        isSignedIn: status === "signed-in",
        email: session?.email ?? "",
        profile,
        tone:
            profile === undefined
                ? undefined
                : PROFILE_TONES[PROFILE_COLORS.find((each) => each === profile.color) ?? PROFILE_COLORS[0]],
        // The profile is forgotten only once the sign-out succeeded; a vendor's permission screen keeps it without a session.
        signOut: () =>
            signOut(() => {
                forgetProfile()
                router.replace(APP_ROUTES.signin)
            }),
    }
}
