import type { KeyVendorId, VendorId } from "@/modules/config"
import type { SimulationActionBody } from "./action"
import type { LogBlock } from "./log"
import type { VendorHeader, WorkbenchTone } from "./workbench"

/** One thing the played person does with one press, beside the phone. The person is added when it is sent. */
export interface QuickAct {
    readonly id: string
    readonly label: string
    /** The action of the control API that does it, without its vendor: `messages`. */
    readonly action: string
    readonly body: SimulationActionBody
}

/** What one call of the app is named in the list beside the phone. */
export interface NamedCall {
    readonly method: string
    /** The start of the path; of several that fit, the longest names the call. */
    readonly path: string
    readonly label: string
    /**
     * Words the address or the body of the call holds, for calls that share a path. A call named by these wins over one named
     * by its path alone, and of several that fit the first in the list.
     */
    readonly holds?: string
}

/** Every screen a preview can show; a vendor with several has one for each. */
export type PreviewScreenId =
    Exclude<VendorId, "meta" | KeyVendorId> | "messenger" | "instagram" | "facebook" | "sepay-shop" | "booking-guest"

/** One of several screens a vendor has: a Page, Messenger. */
interface PreviewScreen {
    readonly id: string
    readonly label: string
    readonly href: string
}

/** The screens of a vendor that has several, and the one that is open. */
export interface PreviewScreens {
    /** The name of the screen on show, over the choice. */
    readonly title: string
    readonly label: string
    readonly items: ReadonlyArray<PreviewScreen>
    readonly current: string
}

/** The desk of a vendor, drawn in the vendor's own look. */
export interface PreviewDesk {
    /** The frame it draws in. The jobs of no row are the look's own buttons. */
    readonly skin: "phone" | "window"
    /** The page of the skin this screen of the preview opens on, where the skin has several. */
    readonly start?: string
    /**
     * True where the screen follows the customer the reader plays: the people stand beside it. Without it the app is
     * the staff's and nobody is played.
     */
    readonly usesPlayed?: boolean
    /**
     * For a skin of a staff app: it has jobs the vendor's app has no button for, so a column stands for them. Holds
     * those of no record; the open record's are the ones with `aside`, and an empty list says there are only those.
     */
    readonly asideJobs?: ReadonlyArray<string>
}

/** What one screen of a preview is filled with; everything else is the same for every vendor. */
export interface PreviewFilling {
    readonly vendor: VendorId
    /** The screens of a vendor that has several; null for one that has a single one. */
    readonly screens: PreviewScreens | null
    /** Set where playing somebody changes nothing on the screen, so no person is offered. */
    readonly isPersonless?: boolean
    /** For a vendor seen at its desk: the middle is that desk. */
    readonly desk?: PreviewDesk
    /** What the played person sends with one press. */
    readonly quick: ReadonlyArray<QuickAct>
    /** What the calls of the app are named in the list beside the phone. */
    readonly calls: ReadonlyArray<NamedCall>
}

/** One person who can be played, as the list beside the phone shows them. */
export interface CastPerson {
    readonly id: string
    readonly name: string
    /** What stands under the disc: the given name, or who they are where they are no customer. */
    readonly shortName: string
    /** The address of their picture; without one letters stand for it. */
    readonly picture?: string
    readonly tone: WorkbenchTone
}

/** What the calls of the app are named, at each vendor. */
export type VendorCalls = Readonly<Record<VendorId, ReadonlyArray<NamedCall>>>

/** Whom a line is about. */
export interface TrafficPerson {
    readonly name: string
    readonly tone: WorkbenchTone
}

/** One line of what the app received or sent. */
export interface TrafficRow {
    readonly id: string
    /** The vendor whose logo stands at the line; left out where the whole list is of one vendor. */
    readonly vendor?: VendorId
    /** The person the webhook is about, where one is known; a call of the app has none. */
    readonly person?: TrafficPerson
    readonly title: string
    readonly time: string
    /** Who answered what. */
    readonly answer: string
    readonly isFailure: boolean
}

/** The newest webhook the app failed: what it answered, what to do, and sending it again. */
export interface TrafficFailure {
    readonly title: string
    readonly description: string
    /** The delivery to send again. */
    readonly replayId: string
}

/** The line that is looked at. */
export interface TrafficChosen {
    /** The answer and the time it took. */
    readonly title: string
    /** The tries that are left; an empty string where there is nothing to say. */
    readonly note: string
    /** The delivery to send again, where the failure above does not offer it; else an empty string. */
    readonly replayId: string
    /** The log with this line open. */
    readonly href: string
    /** What came back, then what was sent; a side with no body is left out. */
    readonly blocks: ReadonlyArray<LogBlock>
}

/** What a vendor shows of the shop: every phone is drawn from this alone. */
export interface VendorAccount {
    readonly name: string
    /** The address of the picture, or null: then the first letters of the name stand there. */
    readonly logo: string | null
    readonly cover: string | null
    readonly kind: string
    readonly description: string
    /** What a customer reads on opening the chat. */
    readonly greeting: string
    readonly phone: string
    readonly address: string
    readonly followers: number
    readonly verified: boolean
    /** The name behind an at sign, where the vendor has one. */
    readonly handle: string
}

/** The words of the page itself: the names of its panes for a screen reader, and the mark under the vendor's name. */
export interface VendorPreviewWords {
    readonly cast: string
    readonly traffic: string
    /** Says that the vendor is simulated, so no screen passes for the real one. */
    readonly note: string
}

/** What the preview of a vendor is drawn from. */
export interface VendorPreviewView {
    readonly screen: PreviewScreenId
    readonly header: VendorHeader
    readonly words: VendorPreviewWords
    readonly filling: PreviewFilling
    /** What the calls of the app are named at every vendor a story may reach. */
    readonly calls: VendorCalls
}
