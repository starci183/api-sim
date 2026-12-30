import { create, type Mutate, type StoreApi, type UseBoundStore } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"
import { LocalStorage } from "@/modules/storage"
import type { BankId, BankSent } from "@/modules/types"

/** The bank each played person pays with, and what they have sent. */
interface BankState {
    readonly banks: Readonly<Record<string, BankId>>
    readonly sent: Readonly<Record<string, ReadonlyArray<BankSent>>>
    /** All each person has sent, in VND. */
    readonly spent: Readonly<Record<string, number>>
    readonly choose: (person: string, bank: BankId) => void
    readonly record: (person: string, entry: BankSent) => void
}

/** How many transfers of one person are kept. */
const KEPT = 20

/** Kept in this browser: the simulator itself has no customer's side of a bank. */
export const useBankStore: UseBoundStore<Mutate<StoreApi<BankState>, [["zustand/persist", unknown]]>> =
    create<BankState>()(
        persist(
            (set) => ({
                banks: {},
                sent: {},
                spent: {},
                choose: (person, bank) => set((state) => ({ banks: { ...state.banks, [person]: bank } })),
                record: (person, entry) =>
                    set((state) => ({
                        sent: { ...state.sent, [person]: [entry, ...(state.sent[person] ?? [])].slice(0, KEPT) },
                        spent: { ...state.spent, [person]: (state.spent[person] ?? 0) + entry.amount },
                    })),
            }),
            { name: "api-sim.bank", storage: createJSONStorage(() => LocalStorage) },
        ),
    )
