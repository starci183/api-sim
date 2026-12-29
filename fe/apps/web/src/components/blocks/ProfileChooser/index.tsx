"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useCurrentProfile, useProfileEditor, useProfiles } from "@/hooks/sim"
import { mapSlot, useSlotLabels } from "@/hooks/slot"
import { PROFILE_COLORS, PROFILE_TONES } from "@/modules/config"
import { navigation, safeNextPath } from "@/modules/routes"
import type { SimulationProfile } from "@/modules/types"
import { ProfileChooserBase, type ChooserProfile, type ProfileChooserWords } from "./component"

/** What a caller of the chooser may ask of it. */
type ProfileChooserProps = {
    /** A vendor's sign-in page: the choice keeps the reader on the address, and the list is gone once one is chosen. */
    readonly isSignIn?: boolean
    /** Where to go after choosing, outside a sign-in page. */
    readonly next?: string
    readonly isManageable?: boolean
}

const toneOf = (profile: SimulationProfile): (typeof PROFILE_TONES)[keyof typeof PROFILE_TONES] =>
    PROFILE_TONES[PROFILE_COLORS.find((each) => each === profile.color) ?? PROFILE_COLORS[0]]

type ProfilesTranslator = ReturnType<typeof useTranslations<"app.profiles">>

/** The chooser's words; the delete question names the profile. */
const chooserWords = (t: ProfilesTranslator, removingName: string): ProfileChooserWords => {
    return {
        title: t("title"),
        choose: t("choose"),
        current: t("current"),
        create: t("create"),
        edit: t("edit"),
        remove: t("remove"),
        menu: t("menu"),
        empty: t("empty"),
        save: t("save"),
        close: t("close"),
        createTitle: t("createTitle"),
        editTitle: t("editTitle"),
        removeTitle: t("removeTitle", { name: removingName }),
        removeDescription: t("removeDescription"),
        cancel: t("cancel"),
        name: t("name"),
        email: t("email"),
        phone: t("phone"),
        color: t("color"),
    }
}

/** The profiles of the simulator: choose who you are, or make a new one. No password is asked for. */
export const ProfileChooser = (props: ProfileChooserProps): ReactElement | null => {
    const t = useTranslations("app.profiles")
    const labelsOf = useSlotLabels()
    const router = navigation.useRouter()
    const { profiles, slot, reload } = useProfiles()
    const current = useCurrentProfile()
    const pick = (id: string): void => {
        current.choose(id)
        if (!props.isSignIn) router.push(safeNextPath(props.next))
    }
    const editor = useProfileEditor(pick)
    const words = chooserWords(t, editor.removing?.name ?? "")
    const find = (id: string): SimulationProfile | undefined => profiles?.find((each) => each.id === id)
    const rows = mapSlot(slot, (read): ReadonlyArray<ChooserProfile> =>
        read.map((profile) => ({
            id: profile.id,
            name: profile.name,
            detail: `${profile.email} · ${profile.phone}`,
            soft: toneOf(profile).soft,
            ink: toneOf(profile).ink,
            isCurrent: profile.id === current.profile?.id,
        })),
    )
    if (props.isSignIn && current.profile) return null
    return (
        <ProfileChooserBase
            props={{
                words,
                profiles: rows,
                labels: labelsOf(t("empty")),
                isManageable: props.isManageable === true,
                isCreateFirst: current.isReady && current.profile === undefined,
                form: editor.form,
                colorOptions: PROFILE_COLORS.map((color) => ({
                    id: color,
                    label: t(`colors.${color}`),
                    color: PROFILE_TONES[color].swatch,
                })),
                isRemoving: editor.removing !== undefined,
                isPending: editor.isPending,
                problem: editor.problem?.message ?? "",
            }}
            on={{
                choose: pick,
                create: editor.openCreate,
                edit: (id) => {
                    const profile = find(id)
                    if (profile) editor.openEdit(profile)
                },
                askRemove: (id) => {
                    const profile = find(id)
                    if (profile) editor.askRemove(profile)
                },
                change: editor.change,
                save: () => void editor.save(),
                remove: async () => {
                    const id = editor.removing?.id
                    if (!(await editor.remove())) return "refused"
                    if (id === current.profile?.id) current.signOut()
                    return "done"
                },
                close: editor.close,
                retry: reload,
            }}
        />
    )
}
