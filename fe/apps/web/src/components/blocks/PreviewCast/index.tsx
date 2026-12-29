"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useBankChoice } from "@/hooks/phone"
import { useCurrentProfile, useProfiles, useVendorDeed } from "@/hooks/sim"
import { usePreviewPaneStore } from "@/hooks/zustand/preview-pane"
import { personToneOf, type VendorId } from "@/modules/config"
import type { QuickAct } from "@/modules/types"
import { PreviewCastBase } from "./component"

/** The vendor, and the phrases its preview offers. */
type PreviewCastProps = {
    readonly vendor: VendorId
    readonly quick: ReadonlyArray<QuickAct>
    /** Nobody is offered to be played: it would change nothing on the screen. */
    readonly isPersonless: boolean
}

/** The people who can be played and their quick phrases, beside a vendor's phone. */
export const PreviewCast = (props: PreviewCastProps): ReactElement => {
    const t = useTranslations("workbench.stage")
    const { profiles } = useProfiles()
    const { profile, choose } = useCurrentProfile()
    const { run, isPending } = useVendorDeed(props.vendor)
    const { open, close } = usePreviewPaneStore()
    const bank = useBankChoice(props.vendor)
    return (
        <PreviewCastBase
            props={{
                words: { cast: t("cast"), quick: t("quick"), other: t("other") },
                people: (profiles ?? []).map((person) => ({
                    id: person.id,
                    name: person.name,
                    tone: personToneOf(person.color),
                })),
                playedId: profile?.id ?? "",
                isLoading: profiles === undefined,
                quick: props.quick,
                isPending,
                choice: props.isPersonless ? undefined : bank?.view,
                hasPeople: !props.isPersonless,
            }}
            on={{
                play: choose,
                // on a phone the list stands over the chat, where the answer is about to appear
                send: ({ action, body }) => {
                    close()
                    void run(action, body)
                },
                openOther: () => open("other"),
                chooseBank: (id) => bank?.choose(id),
            }}
        />
    )
}
