import {
    AdjustmentsHorizontalIcon,
    ArchiveBoxIcon,
    ArrowsUpDownIcon,
    ArrowUturnLeftIcon,
    BellIcon,
    ChatBubbleLeftIcon,
    ChatBubbleLeftRightIcon,
    CheckCircleIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    ClipboardDocumentCheckIcon,
    ClipboardDocumentIcon,
    Cog6ToothIcon,
    ComputerDesktopIcon,
    CubeIcon,
    DocumentTextIcon,
    EllipsisVerticalIcon,
    EyeIcon,
    EyeSlashIcon,
    GlobeAltIcon,
    MagnifyingGlassIcon,
    MinusIcon,
    PhoneIcon,
    PlusIcon,
    QrCodeIcon,
    ShoppingBagIcon,
    TagIcon,
    TruckIcon,
    UserIcon,
    XMarkIcon,
} from "@heroicons/react/24/outline"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { SAPO_UI } from "@/modules/config"

/** The pictures of the app, by what they stand for. */
type SapoGlyphName =
    | "back"
    | "bag"
    | "barcode"
    | "bell"
    | "box"
    | "call"
    | "cart"
    | "chat"
    | "close"
    | "copy"
    | "count"
    | "counter"
    | "done"
    | "draft"
    | "eye"
    | "eyeOff"
    | "filter"
    | "gear"
    | "into"
    | "menu"
    | "message"
    | "minus"
    | "person"
    | "plus"
    | "returns"
    | "search"
    | "sort"
    | "tag"
    | "truck"
    | "web"

interface SapoGlyphProps {
    readonly name: SapoGlyphName
    readonly size?: number
    /** Drawn on a filled ground of this side: a coloured square of the app, or its round button. */
    readonly tile?: number
    readonly isRound?: boolean
    /** The colour of the ground, or of a bare picture. */
    readonly tone?: "blue" | "orange" | "purple" | "green" | "grey" | "pale"
}

type PictureProps = { readonly name: SapoGlyphName; readonly size: number; readonly at: number }

/** The picture itself, at its place on the ground it is drawn on. */
const Picture = (props: PictureProps): ReactElement => {
    const box = { width: props.size, height: props.size, x: props.at, y: props.at }
    return (
        <Fragment reason="external: the simulated vendor's app">
            {
                {
                    back: <ChevronLeftIcon {...box} />,
                    bag: <ShoppingBagIcon {...box} />,
                    barcode: <QrCodeIcon {...box} />,
                    bell: <BellIcon {...box} />,
                    box: <CubeIcon {...box} />,
                    call: <PhoneIcon {...box} />,
                    cart: <ArchiveBoxIcon {...box} />,
                    chat: <ChatBubbleLeftRightIcon {...box} />,
                    close: <XMarkIcon {...box} />,
                    copy: <ClipboardDocumentIcon {...box} />,
                    count: <ClipboardDocumentCheckIcon {...box} />,
                    counter: <ComputerDesktopIcon {...box} />,
                    done: <CheckCircleIcon {...box} />,
                    draft: <DocumentTextIcon {...box} />,
                    eye: <EyeIcon {...box} />,
                    eyeOff: <EyeSlashIcon {...box} />,
                    filter: <AdjustmentsHorizontalIcon {...box} />,
                    gear: <Cog6ToothIcon {...box} />,
                    into: <ChevronRightIcon {...box} />,
                    menu: <EllipsisVerticalIcon {...box} />,
                    message: <ChatBubbleLeftIcon {...box} />,
                    minus: <MinusIcon {...box} />,
                    person: <UserIcon {...box} />,
                    plus: <PlusIcon {...box} />,
                    returns: <ArrowUturnLeftIcon {...box} />,
                    search: <MagnifyingGlassIcon {...box} />,
                    sort: <ArrowsUpDownIcon {...box} />,
                    tag: <TagIcon {...box} />,
                    truck: <TruckIcon {...box} />,
                    web: <GlobeAltIcon {...box} />,
                }[props.name]
            }
        </Fragment>
    )
}

/** One picture of the app, bare or on its filled ground. */
export const SapoGlyph = (props: SapoGlyphProps): ReactElement => {
    const { name, size = 22, tile } = props
    return (
        <Fragment reason="external: the simulated vendor's app">
            {tile === undefined ? (
                <span className={SAPO_UI.source} data-tone={props.tone}>
                    <Picture name={name} size={size} at={0} />
                </span>
            ) : (
                <svg
                    className={SAPO_UI.square}
                    data-tone={props.tone ?? "blue"}
                    width={tile}
                    height={tile}
                    aria-hidden="true"
                >
                    <rect width={tile} height={tile} rx={props.isRound === true ? tile / 2 : 10} />
                    <Picture name={name} size={size} at={(tile - size) / 2} />
                </svg>
            )}
        </Fragment>
    )
}

/** The vendor's own mark, a green square, where the account has no logo. */
export const SapoMark = (): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <svg className={SAPO_UI.square} data-tone="green" width={32} height={32} aria-hidden="true">
            <rect width={32} height={32} rx={8} />
            <text x={16} y={23} textAnchor="middle">
                S
            </text>
        </svg>
    </Fragment>
)
