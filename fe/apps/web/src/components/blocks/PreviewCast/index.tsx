"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useBankChoice } from "@/hooks/phone"
import { useCurrentProfile, useProfiles, useTradeQuick, useVendorAccount, useVendorDeed } from "@/hooks/sim"
import { usePageOwnerStore } from "@/hooks/zustand/page-owner"
import { usePreviewPaneStore } from "@/hooks/zustand/preview-pane"
import { personToneOf, shortNameOf, type VendorId } from "@/modules/config"
import type { QuickAct } from "@/modules/types"
import { PreviewCastBase, type PreviewCastPart } from "./component"

/** The vendor, the phrases its preview offers, and who can be played there. */
type PreviewCastProps = {
    readonly vendor: VendorId
    readonly quick: ReadonlyArray<QuickAct>
    /** The owner of the Page can be played too. */
    readonly hasOwner?: boolean
    /** Nobody is offered to be played: it would change nothing on the screen. */
    readonly isPersonless: boolean
    /** False beside a desk, where the form of everything else stands open. */
    readonly hasOther?: boolean
    /** One half of it, where the vendor's phone stands between the two; both when left out. */
    readonly part?: PreviewCastPart
}

/** Names the owner in the list; no person has this id. */
const OWNER = "owner"

/** The discs drawn as bones while the people are read. */
const LOADING_DISCS = ["one", "two", "three", "four", "five"].map((id) => ({
    id,
    name: id,
    shortName: "xxxx",
    tone: personToneOf("teal"),
}))

/** The people who can be played, the owner of a Page first, and their quick phrases, beside a vendor's phone. */
export const PreviewCast = (props: PreviewCastProps): ReactElement => {
    const t = useTranslations("workbench.stage")
    const { profiles } = useProfiles()
    const { profile, choose } = useCurrentProfile()
    const hasOwner = props.hasOwner === true
    const account = useVendorAccount(props.vendor)
    const quick = useTradeQuick(props.quick)
    const { isPage, play } = usePageOwnerStore()
    const { run, isPending } = useVendorDeed(props.vendor)
    const { open, close } = usePreviewPaneStore()
    const bank = useBankChoice(props.vendor)
    const customers = (profiles ?? []).map((person) => ({
        id: person.id,
        name: person.name,
        shortName: shortNameOf(person.name),
        tone: personToneOf(person.color),
    }))
    const owner = {
        id: OWNER,
        name: account.name,
        shortName: t("owner"),
        tone: personToneOf("teal"),
        ...(account.logo === null ? {} : { picture: account.logo }),
    }
    const everyone = hasOwner ? [owner, ...customers] : customers
    return (
        <PreviewCastBase
            props={{
                words: { cast: t(hasOwner ? "castAll" : "cast"), quick: t("quick"), other: t("other") },
                people: profiles === undefined ? LOADING_DISCS : everyone,
                playedId: hasOwner && isPage ? OWNER : (profile?.id ?? ""),
                isLoading: profiles === undefined,
                quick,
                isPending,
                choice: props.isPersonless ? undefined : bank?.view,
                hasPeople: !props.isPersonless,
                hasOther: props.hasOther ?? true,
                part: props.part,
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
