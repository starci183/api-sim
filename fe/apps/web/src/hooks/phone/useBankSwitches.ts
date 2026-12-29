"use client"

import { useState } from "react"

/** The small things a person switches in the bank app. */
export interface BankSwitches {
    /** The eye was pressed an odd number of times. */
    readonly isToggled: boolean
    readonly toggleBalance: () => void
    readonly isSaved: boolean
    readonly toggleSaved: () => void
    readonly isNoticeShown: boolean
    readonly showNotice: (isShown: boolean) => void
}

/** Holds the eye, the switch that keeps a receiver, and the sheet that says something is not played. */
export const useBankSwitches = (): BankSwitches => {
    const [isToggled, setIsToggled] = useState(false)
    const [isSaved, setIsSaved] = useState(false)
    const [isNoticeShown, setIsNoticeShown] = useState(false)
    return {
        isToggled,
        toggleBalance: () => setIsToggled((toggled) => !toggled),
        isSaved,
        toggleSaved: () => setIsSaved((saved) => !saved),
        isNoticeShown,
        showNotice: setIsNoticeShown,
    }
}
