"use client"

import { useEffect, useEffectEvent, useState } from "react"
import { useBankStore } from "@/hooks/zustand/bank"
import { useShopScopeStore } from "@/hooks/zustand/shop-scope"
import { isPaying, transferOf } from "@/modules/simulation"
import type { BankActions, BankPhoneView } from "@/modules/types"
import { useCurrentProfile } from "./useCurrentProfile"
import { useSimulatedNow } from "./useSimulatedNow"
import { useStoryRun } from "./useStoryRun"

/** The bank app as its own hook gives it. */
interface BankModel {
    readonly props: BankPhoneView
    readonly on: BankActions
}

/** What the customer does in the bank app, one after the other, each this long after the one before, at speed 1. The server pays at 4200. */
const TURNS = [
    { page: "form", afterMs: 800 },
    { page: "amount", afterMs: 400 },
    { page: "content", afterMs: 500 },
    { page: "check", afterMs: 1000 },
    { page: "send", afterMs: 1100 },
] as const

/** One of the things the customer does there. */
type BankTurn = (typeof TURNS)[number]["page"]

/** How far a transfer has come in the bank app. */
interface TurnsTaken {
    /** The transfer. */
    readonly of: string
    readonly count: number
}

/** How many letters and digits the bank's own code has after SIM. */
const CODE_LENGTH = 10
const CODE_RADIX = 36

/** The bank's own code of a transfer a story made: the same one however often the page reads the run. */
const codeOf = (transferId: string): string => {
    const sum = [...transferId].reduce(
        (total, letter) => (total * 31 + (letter.codePointAt(0) ?? 0)) % CODE_RADIX ** (CODE_LENGTH - 1),
        7,
    )
    return `SIM${sum.toString(CODE_RADIX).toUpperCase().padStart(CODE_LENGTH, "0")}`
}

/** What stands in the place of a press the story does by itself. */
const leaveToStory = (): void => undefined

/**
 * Lets a demo story use the bank app. The customer opens a transfer, writes the amount and the words the app of the shop told
 * them, checks both, and stands before the receipt once the server says that the money went through. The server makes the
 * transfer, so none is ever sent from here, and the reader's own press on send waits until the story is over. Without a story
 * that pays, the app is handed back as it is.
 */
export const useStoryBank = (bank: BankModel | undefined): BankModel | undefined => {
    const played = useStoryRun()
    const person = useCurrentProfile().profile?.id ?? ""
    const now = useSimulatedNow()
    const record = useBankStore((state) => state.record)
    const chooseAccount = useShopScopeStore((scope) => scope.chooseAccount)
    const [taken, setTaken] = useState<TurnsTaken>({ of: "", count: 0 })
    const [leftId, setLeftId] = useState("")
    const transfer = played === undefined ? undefined : transferOf(played.run)
    const { id = "", amount = 0, content = "", isWriting = false, isDone = false } = transfer ?? {}
    const speed = played?.run.speed ?? 1
    // a story pays the first account of the shop
    const payee = bank?.props.payees[0]

    const press = useEffectEvent((act: (on: BankActions) => void): void => {
        if (bank !== undefined) act(bank.on)
    })
    const take = useEffectEvent((page: BankTurn): void =>
        press((on) => {
            if (page === "send") return
            // all of it each time: the reader may have touched the order meanwhile
            on.useScanned()
            on.writeAmount(page === "form" ? "" : String(amount))
            on.writeContent(page === "form" || page === "amount" ? "" : content)
            if (page === "check") on.review()
        }),
    )
    useEffect(() => {
        if (!isWriting) return undefined
        press((on) => on.finish())
        chooseAccount(null)
        return () => press((on) => on.finish())
    }, [id, isWriting, chooseAccount])

    const count = taken.of === id ? taken.count : 0
    useEffect(() => {
        const next = isWriting ? TURNS[count] : undefined
        if (next === undefined) return undefined
        const turn = setTimeout(() => {
            take(next.page)
            setTaken({ of: id, count: count + 1 })
        }, next.afterMs / speed)
        return () => clearTimeout(turn)
    }, [id, isWriting, count, speed])

    const code = codeOf(id)
    const keep = useEffectEvent((): void => {
        const isKept = useBankStore.getState().sent[person]?.some((each) => each.code === code) === true
        if (payee === undefined || isKept) return
        const { holder, bank: name, number } = payee
        const at = now ?? new Date().toISOString()
        record(person, { code, at, amount, content, holder, bank: name, number })
    })
    const isKeepable = isDone && person !== "" && payee !== undefined
    useEffect(() => {
        if (isKeepable) keep()
    }, [isKeepable, code])

    if (bank === undefined || played === undefined || !isPaying(played.story)) return bank
    const isPlaying = played.run.stage === "playing"
    const receipt = isDone && leftId !== id ? bank.props.history.find((line) => line.code === code) : undefined
    const leave = (): void => setLeftId(id)
    return {
        props: {
            ...bank.props,
            ...(receipt === undefined ? {} : { stage: "receipt", receipt }),
            isPending: isWriting ? count === TURNS.length : isPlaying || bank.props.isPending,
        },
        on: {
            ...bank.on,
            ...(isPlaying ? { send: leaveToStory } : {}),
            ...(receipt === undefined ? {} : { finish: leave, back: leave }),
        },
    }
}
