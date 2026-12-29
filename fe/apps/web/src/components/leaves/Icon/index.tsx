import {
    ArrowRightStartOnRectangleIcon,
    ArrowsRightLeftIcon,
    BuildingStorefrontIcon,
    CheckIcon,
    ChevronRightIcon,
    ClipboardDocumentIcon,
    DocumentTextIcon,
    EllipsisHorizontalIcon,
    HomeIcon,
    KeyIcon,
    ListBulletIcon,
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
    | "done"
    | "copy"
    | "key"

/** The glyph of each meaning, for a Grammar component that draws the icon itself. */
export const ICON_SOURCES: Readonly<Record<IconName, IconSource>> = {
    overview: HomeIcon,
    logs: ListBulletIcon,
    vendors: BuildingStorefrontIcon,
    assistant: RobotIcon,
    more: EllipsisHorizontalIcon,
    document: DocumentTextIcon,
    switch: ArrowsRightLeftIcon,
    signOut: ArrowRightStartOnRectangleIcon,
    /** The row leads somewhere. */
    open: ChevronRightIcon,
    /** The step is finished. */
    done: CheckIcon,
    copy: ClipboardDocumentIcon,
    /** An access key. */
    key: KeyIcon,
}

/** Which glyph is drawn. */
type IconProps = { readonly name: IconName }

/** A decorative glyph named by what it means; the words beside it say the same. */
export const Icon = (props: IconProps): ReactElement => (
    <GrammarIcon source={ICON_SOURCES[props.name]} usage="control" />
)
