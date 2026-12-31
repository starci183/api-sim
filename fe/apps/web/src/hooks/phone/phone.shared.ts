import type { SidedMessage } from "@/modules/types"

/** The messages one side wrote in a row: a chat gives such a group one picture and one time. One that is wide stands alone. */
export const groupsBySide = <Message extends SidedMessage>(
    messages: ReadonlyArray<Message>,
): ReadonlyArray<ReadonlyArray<Message>> =>
    messages.reduce<ReadonlyArray<ReadonlyArray<Message>>>((groups, message) => {
        const last = groups.at(-1)
        const isTogether =
            !message.day && last?.[0]?.side === message.side && last[0].isWide !== true && message.isWide !== true
        return isTogether ? [...groups.slice(0, -1), [...last, message]] : [...groups, [message]]
    }, [])

/** The letters that stand for the picture of an account: the first of its first and of its last word. */
export const initialsOf = (name: string): string => {
    const words = name.trim().split(/\s+/)
    const letters = words.length > 1 ? [words[0], words.at(-1)] : words
    return letters
        .map((word) => word?.at(0) ?? "")
        .join("")
        .toUpperCase()
}

/** What the shop's code asks for, in VND, and its transfer text. */
export const SCANNED = { amount: 150_000, content: "DH1003" } as const
