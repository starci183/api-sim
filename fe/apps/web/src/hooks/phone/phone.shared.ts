import type { MetaPhoneConversation, PhoneChatMessage, PhoneReply, SidedMessage } from "@/modules/types"

/** The messages one side wrote in a row: a chat gives such a group one picture and one time. */
export const groupsBySide = <Message extends SidedMessage>(
    messages: ReadonlyArray<Message>,
): ReadonlyArray<ReadonlyArray<Message>> =>
    messages.reduce<ReadonlyArray<ReadonlyArray<Message>>>((groups, message) => {
        const last = groups.at(-1)
        return last?.[0]?.side === message.side ? [...groups.slice(0, -1), [...last, message]] : [...groups, [message]]
    }, [])

/** Where a picture of a shop is served, or null for none. */
export const shopPictureSrc = (id: string | null): string | null =>
    id === null ? null : `/_sim/pictures/${encodeURIComponent(id)}`

/** The letter that stands for an account with no picture. */
export const firstLetter = (name: string): string => name.trim().charAt(0).toUpperCase()

/** The messages of a thread as a phone draws them; those of the person stand on their side. */
export const messagesOf = (thread: MetaPhoneConversation | undefined): ReadonlyArray<PhoneChatMessage> =>
    (thread?.messages ?? []).map((message) => ({
        id: message.id,
        side: message.from === "page" ? "page" : "person",
        text: message.text === null || message.text === "" ? null : message.text,
        picture: message.attachments.find((attachment) => attachment.type === "image")?.url ?? null,
    }))

/** The buttons the Page offers now: only under its own message while that is the last one. */
export const repliesOf = (thread: MetaPhoneConversation | undefined): ReadonlyArray<PhoneReply> => {
    const last = thread?.messages.at(-1)
    return last?.from === "page" ? (last.quickReplies ?? []) : []
}

/** Whether the Page is writing now, by the simulated time. */
export const isTypingAt = (thread: MetaPhoneConversation | undefined, now: string | undefined): boolean => {
    const until = thread?.typingUntil
    return typeof until === "string" && now !== undefined && Date.parse(until) > Date.parse(now)
}

/** Whether the Page has seen the last message the person wrote. */
export const isSeen = (thread: MetaPhoneConversation | undefined): boolean => {
    const mine = thread?.messages.findLast((message) => message.from === "customer")
    const seen = thread?.seenByPageAt
    return mine !== undefined && typeof seen === "string" && Date.parse(seen) >= Date.parse(mine.at)
}
