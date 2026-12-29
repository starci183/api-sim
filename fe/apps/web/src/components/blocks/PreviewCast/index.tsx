"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useBankChoice } from "@/hooks/phone"
import { useCurrentProfile, useProfiles, useVendorAccount, useVendorDeed } from "@/hooks/sim"
import { usePageOwnerStore } from "@/hooks/zustand/page-owner"
import { usePreviewPaneStore } from "@/hooks/zustand/preview-pane"
import { personToneOf, type VendorId } from "@/modules/config"
import type { QuickAct } from "@/modules/types"
import { PreviewCastBase } from "./component"

/** The vendor, the phrases its preview offers, and whether the owner of its Page can be played too. */
type PreviewCastProps = {
    readonly vendor: VendorId
    readonly quick: ReadonlyArray<QuickAct>
    readonly hasOwner?: boolean
}

/** Names the owner in the list; no person has this id. */
const OWNER = "owner"

/** The people who can be played, the owner of a Page first, and their quick phrases, beside a vendor's phone. */
export const PreviewCast = (props: PreviewCastProps): ReactElement => {
    const t = useTranslations("workbench.stage")
    const { profiles } = useProfiles()
    const { profile, choose } = useCurrentProfile()
    const hasOwner = props.hasOwner === true
    const account = useVendorAccount(props.vendor)
    const { isPage, play } = usePageOwnerStore()
    const { run, isPending } = useVendorDeed(props.vendor)
    const { open, close } = usePreviewPaneStore()
    const bank = useBankChoice(props.vendor)
    const customers = (profiles ?? []).map((person) => ({
        id: person.id,
        name: person.name,
        tone: personToneOf(person.color),
    }))
    const owner = {
        id: OWNER,
        name: account.name,
        role: t("owner"),
        tone: personToneOf("teal"),
        ...(account.logo === null ? {} : { picture: account.logo }),
    }
    return (
        <PreviewCastBase
            props={{
                words: { cast: t(hasOwner ? "castAll" : "cast"), quick: t("quick"), other: t("other") },
                people: hasOwner ? [owner, ...customers] : customers,
                playedId: hasOwner && isPage ? OWNER : (profile?.id ?? ""),
                isLoading: profiles === undefined,
                quick: props.quick,
                isPending,
                choice: bank?.view,
            }}
            on={{
                play: (id) => {
                    play(id === OWNER)
                    if (id !== OWNER) choose(id)
                },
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
