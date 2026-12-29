import type { SidedMessage } from "@/modules/types"

/** The messages one side wrote in a row: a chat gives such a group one picture and one time. */
export const groupsBySide = <Message extends SidedMessage>(
    messages: ReadonlyArray<Message>,
): ReadonlyArray<ReadonlyArray<Message>> =>
    messages.reduce<ReadonlyArray<ReadonlyArray<Message>>>((groups, message) => {
        const last = groups.at(-1)
        return last?.[0]?.side === message.side ? [...groups.slice(0, -1), [...last, message]] : [...groups, [message]]
    }, [])
