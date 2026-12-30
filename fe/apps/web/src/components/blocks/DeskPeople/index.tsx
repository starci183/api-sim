"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useCurrentProfile, useProfiles } from "@/hooks/sim"
import { useDeskReaderStore } from "@/hooks/zustand/desk-reader"
import { DeskPeopleBase } from "./component"

/** Who is played at a vendor whose window takes the column the people would stand in. */
export const DeskPeople = (): ReactElement | null => {
    const t = useTranslations("workbench.stage")
    const { profiles } = useProfiles()
    const { profile, choose } = useCurrentProfile()
    const hasCustomer = useDeskReaderStore((state) => state.played > 0)
    if (!hasCustomer) return null
    return (
        <DeskPeopleBase
            props={{
                label: t("cast"),
                people: (profiles ?? []).map((person) => ({ id: person.id, label: person.name })),
                playedId: profile?.id ?? "",
            }}
            on={{ play: choose }}
        />
    )
}
