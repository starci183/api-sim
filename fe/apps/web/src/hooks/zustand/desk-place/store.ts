import { create, type StoreApi, type UseBoundStore } from "zustand"
import type { DeskPlace } from "@/modules/types"

interface DeskPlaceState {
    /** Where the reader stands, by vendor and starting page. */
    readonly places: Readonly<Record<string, DeskPlace>>
    readonly keep: (key: string, place: DeskPlace) => void
    /** What a skin keeps between its screens, by vendor and starting page. */
    readonly kept: Readonly<Record<string, Readonly<Record<string, string>>>>
    readonly hold: (key: string, name: string, value: string) => void
}

/** The frame, its zoom and the column beside it show one place of a desk. */
export const useDeskPlaceStore: UseBoundStore<StoreApi<DeskPlaceState>> = create<DeskPlaceState>()((set) => ({
    places: {},
    keep: (key, place) => set((was) => ({ places: { ...was.places, [key]: place } })),
    kept: {},
    hold: (key, name, value) => set((was) => ({ kept: { ...was.kept, [key]: { ...was.kept[key], [name]: value } } })),
}))
