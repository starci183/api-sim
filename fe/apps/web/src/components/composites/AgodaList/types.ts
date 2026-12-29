import type { AgodaView } from "@/modules/types"

/** What a list is drawn from. */
export type RowsProps = {
    readonly view: AgodaView
    readonly fresh: ReadonlyArray<string>
    readonly open: (id: string) => void
}

/** The reservations also lead to their threads. */
export type BookingsProps = RowsProps & { readonly openThread: (id: string) => void }
