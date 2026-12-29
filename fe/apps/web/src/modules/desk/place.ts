import type { DeskJob, DeskPlace, DeskSkinScreen } from "@/modules/types"

/** The id of the records among the pages of a skin. */
const LIST = "list"

/** Where a skin opens. */
export const startPlace = (start: string = LIST): DeskPlace => ({
    page: start === LIST ? null : start,
    kindId: "",
    rowId: "",
    waiting: null,
    isMoved: false,
})

/** A page of the skin, or the list. */
export const goToPage = (place: DeskPlace, pageId: string): DeskPlace => ({
    ...place,
    page: pageId === LIST ? null : pageId,
    rowId: "",
    waiting: null,
    isMoved: true,
})

/** The list of one kind of record. */
export const openKind = (place: DeskPlace, kindId: string): DeskPlace => ({ ...goToPage(place, LIST), kindId })

/** One record. */
export const openRow = (place: DeskPlace, rowId: string): DeskPlace => ({ ...goToPage(place, LIST), rowId })

/** A job that waits for input or for a yes, over what is on screen. */
export const waitFor = (place: DeskPlace, rowId: string, job: DeskJob): DeskPlace => ({
    ...place,
    waiting: { rowId, job },
    isMoved: true,
})

/** One step back: off the job first, then off the record. */
export const stepBack = (place: DeskPlace): DeskPlace =>
    place.waiting === null ? { ...place, rowId: "", isMoved: true } : { ...place, waiting: null, isMoved: true }

/** The screen of the records that is on show; a page of the skin stands in front of it while no job waits. */
export const screenOf = (place: DeskPlace, rowCount: number, isOpen: boolean): DeskSkinScreen => {
    if (place.waiting !== null) return place.waiting.job.ask === null ? "dialog" : "form"
    if (rowCount === 0) return "empty"
    return isOpen ? "record" : "list"
}
