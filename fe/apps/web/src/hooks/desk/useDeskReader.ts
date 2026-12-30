"use client"

import { useEffect } from "react"
import { useDeskReaderStore } from "@/hooks/zustand/desk-reader"
import type { DeskSkin } from "@/modules/types"

/** Tells the page who reads this frame while it is on screen. */
export const useDeskReader = (skin: DeskSkin | undefined): void => {
    const enter = useDeskReaderStore((state) => state.enter)
    const leave = useDeskReaderStore((state) => state.leave)
    const who = skin?.usesPlayed === true ? "played" : "staff"
    useEffect(() => {
        if (skin === undefined) return undefined
        enter(who)
        return () => leave(who)
    }, [skin, who, enter, leave])
}
