"use client"

import { useTranslations } from "next-intl"
import { useSession, useSignOut } from "@/hooks/auth"
import { usePageOwnerStore } from "@/hooks/zustand/page-owner"
import { personToneOf } from "@/modules/config"
import { APP_ROUTES, navigation } from "@/modules/routes"
import { useCurrentProfile } from "./useCurrentProfile"
import { useVendorAccount } from "./useVendorAccount"

/** Who is played now, as the frame of the tool names them. */
export interface Played {
    readonly name: string
    /** What they are here: played, or the owner of the Page. */
    readonly role: string
    /** The email of a person; an empty string for the owner of a Page, who has none. */
    readonly email: string
    readonly tone: ReturnType<typeof personToneOf>
    /** The address of their picture, or null: then letters stand for it. */
    readonly picture: string | null
}

/** The reader of the tool: whom they play, the account they signed in with, and the way out. */
export interface Account {
    readonly isSignedIn: boolean
    /** The email of the real account; an empty string while it is unknown. */
    readonly email: string
    /** Absent until somebody is chosen. */
    readonly played: Played | undefined
    readonly signOut: () => void
}

/** The owner of the Page while the Facebook phone is played as one, else the chosen person. */
const usePlayed = (): Played | undefined => {
    const role = useTranslations("app.shell")
    const owner = useTranslations("workbench.stage")
    const { profile } = useCurrentProfile()
    const page = useVendorAccount("meta")
    const isPage = usePageOwnerStore((state) => state.isPage)
    if (isPage)
        return { name: page.name, role: owner("owner"), email: "", tone: personToneOf("teal"), picture: page.logo }
    if (profile === undefined) return undefined
    const { name, email, color } = profile
    return { name, role: role("playing"), email, tone: personToneOf(color), picture: null }
}

/** Who uses the tool now, for every part of the frame that names them. */
export const useAccount = (): Account => {
    const router = navigation.useRouter()
    const played = usePlayed()
    const { signOut: forgetProfile } = useCurrentProfile()
    const { status, session } = useSession()
    const { signOut } = useSignOut()
    return {
        isSignedIn: status === "signed-in",
        email: session?.email ?? "",
        played,
        // The profile is forgotten only once the sign-out succeeded; a vendor's permission screen keeps it without a session.
        signOut: () =>
            signOut(() => {
                forgetProfile()
                router.replace(APP_ROUTES.signin)
            }),
    }
}
