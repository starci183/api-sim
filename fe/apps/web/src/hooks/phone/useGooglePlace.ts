"use client"

import { useState } from "react"
import { usePhoneWorld } from "@/hooks/sim"
import { googlePlaceOf, type GoogleStateReview } from "@/modules/vendor-state"

/** Where the person stands: on the place, writing a review, or asked whether to delete it. */
export type PlaceStep = "place" | "write" | "delete"

/** The shop's place as the played person sees it, and what they can do there. */
export interface GooglePlace {
    readonly isDown: boolean
    /** The newest first; nothing until they are read. */
    readonly reviews: ReadonlyArray<GoogleStateReview> | undefined
    /** The review of the played person, if they left one. */
    readonly mine: GoogleStateReview | undefined
    readonly isPlayed: boolean
    readonly step: PlaceStep
    readonly stars: number
    readonly comment: string
    readonly clock: string
    readonly isSending: boolean
    /** Opens the writing screen, on the old review when there is one. */
    readonly write: (stars?: number) => void
    readonly rate: (stars: number) => void
    readonly type: (comment: string) => void
    readonly askToDelete: () => void
    readonly back: () => void
    readonly publish: () => void
    readonly remove: () => void
}

/** Reads and writes the reviews of the shop's place. */
export const useGooglePlace = (): GooglePlace => {
    const world = usePhoneWorld("google", true)
    const [step, setStep] = useState<PlaceStep>("place")
    const [stars, setStars] = useState(0)
    const [comment, setComment] = useState("")
    const [isSending, setIsSending] = useState(false)
    const place = googlePlaceOf(world.state)
    const reviews = place?.reviews.toSorted((a, b) => b.updated.localeCompare(a.updated))
    const mine = reviews?.find((each) => each.profileId === world.personId)
    const send = async (action: string, body: Readonly<Record<string, string | number>>): Promise<void> => {
        if (place === undefined || isSending) return
        setIsSending(true)
        const isDone = await world.run(action, { locationId: place.id, ...body })
        setIsSending(false)
        if (isDone) setStep("place")
    }
    return {
        isDown: world.isDown,
        reviews,
        mine,
        isPlayed: world.personId !== "",
        step,
        stars,
        comment,
        clock: world.now,
        isSending,
        write: (picked) => {
            setStars(picked ?? mine?.stars ?? 0)
            setComment(mine?.comment ?? "")
            setStep("write")
        },
        rate: setStars,
        type: setComment,
        askToDelete: () => setStep("delete"),
        back: () => setStep("place"),
        publish: () => {
            const words = comment.trim()
            if (stars > 0) void send("reviews", words === "" ? { stars } : { stars, comment: words })
        },
        remove: () => {
            setStars(0)
            void send("reviews-delete", {})
        },
    }
}
