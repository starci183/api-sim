"use client"

import { useEffect, useRef, useSyncExternalStore } from "react"
import { useZaloSeenStore } from "@/hooks/zustand/zalo-seen"

const onVisibility = (notify: () => void): (() => void) => {
    document.addEventListener("visibilitychange", notify)
    return () => document.removeEventListener("visibilitychange", notify)
}

/**
 * Tells Zalo that the played person saw what the account wrote, as soon as it stands on a phone in front of the reader. A message is
 * told of once: its data then says when it was seen, and until that is read again its id is kept here.
 */
export const useZaloSeen = (unseen: ReadonlyArray<string>, read: () => void): void => {
    const isTold = useZaloSeenStore((choice) => choice.isTold)
    const isInFront = useSyncExternalStore(
        onVisibility,
        () => document.visibilityState === "visible",
        () => false,
    )
    const told = useRef(new Set<string>())
    useEffect(() => {
        const fresh = unseen.filter((id) => !told.current.has(id))
        if (!isTold || !isInFront || fresh.length === 0) return
        for (const id of fresh) told.current.add(id)
        read()
    }, [unseen, read, isTold, isInFront])
}
