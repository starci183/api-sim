"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useCurrentProfile } from "@/hooks/sim"
import { PhoneHeadBase } from "./component"

/** Whether a person is played on this phone. */
type PhoneHeadProps = { readonly hasPerson: boolean }

/** The words over a simulated phone: what it is, and whom one is on it. */
export const PhoneHead = (props: PhoneHeadProps): ReactElement => {
    const t = useTranslations("workbench.stage")
    const { profile } = useCurrentProfile()
    const who = props.hasPerson && profile !== undefined ? t("phoneOf", { name: profile.name }) : ""
    return <PhoneHeadBase props={{ title: t("phoneTitle"), who }} />
}
