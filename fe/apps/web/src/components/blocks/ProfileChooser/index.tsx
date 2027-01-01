"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useFocusHome } from "@/hooks/effects"
import { useCurrentProfile, useIsPhone, useProfileEditor, useProfiles, useViewerRights } from "@/hooks/sim"
import { mapSlot, useSlotLabels } from "@/hooks/slot"
import { personToneOf, PROFILE_COLORS, PROFILE_TONES } from "@/modules/config"
import { navigation, safeNextPath } from "@/modules/routes"
import type { SimulationProfile } from "@/modules/types"
import { ProfileChooserBase, type ChooserProfile, type ProfileChooserWords } from "./component"

/** What a caller of the page gives. */
type ProfileChooserProps = {
    /** Where to go after choosing. */
    readonly next?: string
}

type ProfilesTranslator = ReturnType<typeof useTranslations<"app.profiles">>

/** The page's words; the delete question names the person. */
const chooserWords = (t: ProfilesTranslator, removingName: string, isShared: boolean): ProfileChooserWords => ({
    pageTitle: t("pageTitle"),
    intro: t("intro"),
    create: t("create"),
    chooseFirst: t("chooseFirst"),
    currentTitle: t("currentTitle"),
    othersTitle: t("othersTitle"),
    shared: t(isShared ? "shared" : "sharedAndOwn"),
    choose: t("choose"),
    edit: t("edit"),
    remove: t("remove"),
    lastOne: t("lastOne"),
    empty: t("empty"),
    createTitle: t("createTitle"),
    editTitle: t("editTitle"),
    createSave: t("createSave"),
    editSave: t("editSave"),
    discard: t("discard"),
    close: t("close"),
    removeTitle: t("removeTitle", { name: removingName }),
    removeDescription: t("removeDescription"),
    confirmRemove: t("confirmRemove"),
    cancel: t("cancel"),
    name: t("name"),
    email: t("email"),
    phone: t("phone"),
    color: t("color"),
})

/** The played people of the simulator. No password is asked for. */
export const ProfileChooser = (props: ProfileChooserProps): ReactElement => {
    const t = useTranslations("app.profiles")
    const labelsOf = useSlotLabels()
    const router = navigation.useRouter()
    const isPhone = useIsPhone()
    const { profiles, slot, reload } = useProfiles()
    const current = useCurrentProfile()
    const { isOperator, isShared } = useViewerRights()
    const pick = (id: string): void => {
        current.choose(id)
        router.push(safeNextPath(props.next))
    }
    const editor = useProfileEditor(pick)
    // until the people are read there is nothing to watch: the first read takes no focus
    useFocusHome(profiles === undefined ? undefined : String(profiles.length), t("currentTitle"))
    const refusal = t(editor.removing === undefined ? "saveFailed" : "removeFailed")
    const words = chooserWords(t, editor.removing?.name ?? "", isShared)
    const find = (id: string): SimulationProfile | undefined => profiles?.find((each) => each.id === id)
    const rows = mapSlot(slot, (read): ReadonlyArray<ChooserProfile> =>
        read.map((profile) => ({
            id: profile.id,
            name: profile.name,
            email: profile.email,
            phone: profile.phone,
            soft: personToneOf(profile.color).soft,
            ink: personToneOf(profile.color).ink,
            isCurrent: profile.id === current.profile?.id,
            canChange: isOperator || profile.ownerId !== undefined,
            menuLabel: t("menu", { name: profile.name }),
        })),
    )
    return (
        <ProfileChooserBase
            props={{
                words,
                isPhone,
                profiles: rows,
                labels: { ...labelsOf(t("empty")), error: t("failed") },
                isChoosingFirst: current.isReady && current.profile === undefined,
                form: editor.form,
                colorOptions: PROFILE_COLORS.map((color) => ({
                    id: color,
                    label: t(`colors.${color}`),
                    color: PROFILE_TONES[color].swatch,
                })),
                isRemoving: editor.removing !== undefined,
                isPending: editor.isPending,
                problem: editor.problem === null ? "" : refusal,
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
