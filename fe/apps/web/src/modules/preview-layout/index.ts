import type { PreviewDesk } from "@/modules/types"

/** What stands beside the middle of a preview. */
interface PreviewBeside {
    readonly jobs: PreviewDesk["asideJobs"]
    readonly hasPeople: boolean
    /** The jobs ask who does them, where the screen follows nobody. */
    readonly asksWho: boolean
    readonly hasNoCast: boolean
}

/**
 * What stands beside the middle. Beside a skin stand the people only where its screen follows one, else only the jobs
 * it has no button for; a window takes their column.
 */
export const besideOf = (desk: PreviewDesk | undefined): PreviewBeside => {
    const hasPeople = desk === undefined || desk.usesPlayed === true
    return {
        jobs: desk?.asideJobs,
        hasPeople,
        asksWho: desk !== undefined && desk.usesPlayed !== true,
        hasNoCast: desk?.skin === "window" || (!hasPeople && desk?.asideJobs === undefined),
    }
}

/** A phone with nobody beside it: what the app received stands at its right. */
const LONE_PANES = {
    areas: { base: ["main"], medium: ["main traffic"] },
    columns: { base: ["fill"], medium: ["fill", "standard"] },
    rows: { base: ["auto"], medium: ["fill"] },
} as const

/**
 * A vendor seen on a phone: who is played, the white pane with the phone, what the app received. Where three columns
 * leave the phone too little, the two grey ones stand over each other.
 */
const PHONE_PANES = {
    areas: { base: ["main"], medium: ["cast main", "traffic main"], wide: ["cast main traffic"] },
    columns: { base: ["fill"], medium: ["standard", "fill"], wide: ["list", "fill", "standard"] },
    rows: { base: ["auto"], medium: ["auto", "fill"], wide: ["fill"] },
} as const

/** A browser window needs the width: the people stand over it and the column of the person falls away. */
const WINDOW_PANES = {
    areas: { base: ["main"], medium: ["main traffic"] },
    columns: { base: ["fill"], medium: ["fill", "standard"] },
    rows: { base: ["fill"], medium: ["fill"] },
} as const

/** Which panes stand: by the desk the vendor is seen at, and whether anything stands beside it. */
export const panesOf = (
    atDesk: PreviewDesk | undefined,
    hasNoCast: boolean,
): typeof LONE_PANES | typeof PHONE_PANES | typeof WINDOW_PANES => {
    if (atDesk !== undefined) return WINDOW_PANES
    return hasNoCast ? LONE_PANES : PHONE_PANES
}
