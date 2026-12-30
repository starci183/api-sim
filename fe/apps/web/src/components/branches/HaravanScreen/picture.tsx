import {
    ArchiveBoxIcon,
    ArrowLeftIcon,
    Bars3Icon,
    BellIcon,
    ChartBarIcon,
    ChatBubbleOvalLeftIcon,
    CheckCircleIcon,
    ChevronDownIcon,
    Cog6ToothIcon,
    CubeIcon,
    EllipsisVerticalIcon,
    HomeIcon,
    MagnifyingGlassIcon,
    PlusCircleIcon,
    PrinterIcon,
    QuestionMarkCircleIcon,
    ShoppingBagIcon,
    Squares2X2Icon,
    TagIcon,
    TruckIcon,
    UserIcon,
    XMarkIcon,
} from "@heroicons/react/24/outline"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** The pictures of the admin, by what they stand for. */
export type HaravanGlyphName =
    | "apps"
    | "back"
    | "bell"
    | "chat"
    | "close"
    | "config"
    | "customers"
    | "done"
    | "down"
    | "help"
    | "home"
    | "menu"
    | "more"
    | "orders"
    | "plus"
    | "print"
    | "products"
    | "promo"
    | "report"
    | "search"
    | "ship"
    | "stock"

interface HaravanGlyphProps {
    readonly name: HaravanGlyphName
    readonly size?: number
}

/** One picture of the admin. */
export const HaravanGlyph = (props: HaravanGlyphProps): ReactElement => {
    const box = { width: props.size ?? 18, height: props.size ?? 18 }
    return (
        <Fragment reason="external: the simulated vendor's app">
            {
                {
                    apps: <Squares2X2Icon {...box} />,
                    back: <ArrowLeftIcon {...box} />,
                    bell: <BellIcon {...box} />,
                    chat: <ChatBubbleOvalLeftIcon {...box} />,
                    close: <XMarkIcon {...box} />,
                    config: <Cog6ToothIcon {...box} />,
                    customers: <UserIcon {...box} />,
                    done: <CheckCircleIcon {...box} />,
                    down: <ChevronDownIcon {...box} />,
                    help: <QuestionMarkCircleIcon {...box} />,
                    home: <HomeIcon {...box} />,
                    menu: <Bars3Icon {...box} />,
                    more: <EllipsisVerticalIcon {...box} />,
                    orders: <ShoppingBagIcon {...box} />,
                    plus: <PlusCircleIcon {...box} />,
                    print: <PrinterIcon {...box} />,
                    products: <CubeIcon {...box} />,
                    promo: <TagIcon {...box} />,
                    report: <ChartBarIcon {...box} />,
                    search: <MagnifyingGlassIcon {...box} />,
                    ship: <TruckIcon {...box} />,
                    stock: <ArchiveBoxIcon {...box} />,
                }[props.name]
            }
        </Fragment>
    )
}
