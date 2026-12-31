import {
    AdjustmentsHorizontalIcon,
    ArrowRightStartOnRectangleIcon,
    ArrowsPointingInIcon,
    ArrowsPointingOutIcon,
    ArrowsRightLeftIcon,
    CheckIcon,
    ChevronDoubleLeftIcon,
    ChevronDoubleRightIcon,
    ChevronDownIcon,
    ChevronRightIcon,
    ClipboardDocumentIcon,
    ClockIcon,
    DocumentTextIcon,
    EllipsisHorizontalIcon,
    HomeIcon,
    KeyIcon,
    ListBulletIcon,
    PlayIcon,
    PlusIcon,
    Squares2X2Icon,
} from "@heroicons/react/24/outline"
import { RobotIcon } from "@starci/heroicons/24/outline"
import { Icon as GrammarIcon, type IconSource } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** The meaning of one glyph. */
type IconName =
    | "overview"
    | "logs"
    | "vendors"
    | "assistant"
    | "more"
    | "document"
    | "switch"
    | "signOut"
    | "open"
    | "menu"
    | "collapse"
    | "expand"
    | "done"
    | "copy"
    | "key"
    | "later"
    | "enlarge"
    | "reduce"
    | "play"
    | "add"
    | "filter"

/** The glyph of each meaning, for a Grammar component that draws the icon itself. */
export const ICON_SOURCES: Readonly<Record<IconName, IconSource>> = {
    overview: HomeIcon,
    logs: ListBulletIcon,
    vendors: Squares2X2Icon,
    assistant: RobotIcon,
    more: EllipsisHorizontalIcon,
    document: DocumentTextIcon,
    switch: ArrowsRightLeftIcon,
    signOut: ArrowRightStartOnRectangleIcon,
    /** The row leads somewhere. */
    open: ChevronRightIcon,
    /** A menu drops from it. */
    menu: ChevronDownIcon,
    collapse: ChevronDoubleLeftIcon,
    expand: ChevronDoubleRightIcon,
    /** The step is finished. */
    done: CheckIcon,
    copy: ClipboardDocumentIcon,
    /** An access key. */
    key: KeyIcon,
    /** It goes on after the person has left. */
    later: ClockIcon,
    /** It opens over the whole window, and goes back. */
    enlarge: ArrowsPointingOutIcon,
    reduce: ArrowsPointingInIcon,
    /** It plays something from its start. */
    play: PlayIcon,
    /** A new one is made. */
    add: PlusIcon,
    /** It narrows a list. */
    filter: AdjustmentsHorizontalIcon,
}

/** Which glyph is drawn. */
type IconProps = { readonly name: IconName }

/** A decorative glyph named by what it means; the words beside it say the same. */
export const Icon = (props: IconProps): ReactElement => (
    <GrammarIcon source={ICON_SOURCES[props.name]} usage="control" />
)
