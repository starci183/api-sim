"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useCurrentProfile, useProfiles } from "@/hooks/sim"
import { DeskPeopleBase } from "./component"

/** Who is played at a vendor whose window takes the column the people would stand in. */
export const DeskPeople = (): ReactElement => {
    const t = useTranslations("workbench.stage")
    const { profiles } = useProfiles()
    const { profile, choose } = useCurrentProfile()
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
