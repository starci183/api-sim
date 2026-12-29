import type { DataSlot } from "@/modules/types"

/** The part of a read a slot is folded from. */
export interface SlotSource<T> {
    readonly data: T | undefined
    readonly error: Error | undefined
}

/** Folds one read into a slot: waiting until it answers, failed only while there is no earlier answer to keep showing. */
export const slotOfSwr = <T>(source: SlotSource<T>): DataSlot<T> => {
    if (source.data !== undefined) return { items: source.data }
    if (source.error !== undefined) return { isError: true }
    return { isLoading: true }
}

/** Carries a slot's stage over to the view made of its items. */
export const mapSlot = <T, U>(slot: DataSlot<T>, view: (items: T) => U): DataSlot<U> =>
    "items" in slot && slot.items !== undefined ? { items: view(slot.items) } : slotWithoutItems(slot)

const slotWithoutItems = <T, U>(slot: DataSlot<T>): DataSlot<U> => {
    if (slot.isError === true) return { isError: true }
    if (slot.isForbidden === true) return { isForbidden: true }
    if (slot.isEmpty === true) return { isEmpty: true }
    return { isLoading: true }
}
