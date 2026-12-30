"use client"

import { useEffect } from "react"
import { useDeskReaderStore } from "@/hooks/zustand/desk-reader"

/** Tells the page who reads this frame while it is on screen. */
export const useDeskReader = (who: "staff" | "played" | undefined): void => {
    const enter = useDeskReaderStore((state) => state.enter)
    const leave = useDeskReaderStore((state) => state.leave)
    useEffect(() => {
        if (who === undefined) return undefined
        enter(who)
        return () => leave(who)
    }, [who, enter, leave])
}
