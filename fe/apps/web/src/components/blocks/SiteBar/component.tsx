import { Avatar, Badge, Cluster, Heading, PlainPressable, Popover, Stack, Text, TopBar } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { AccountPanel, type AccountPanelWords } from "@/components/composites/AccountPanel"
import { PersonLine } from "@/components/composites/PersonLine"
import { ShopLine } from "@/components/composites/ShopLine"
import { ShopMenu } from "@/components/composites/ShopMenu"
import { SiteBrand } from "@/components/composites/SiteBrand"
import { Icon } from "@/components/leaves/Icon"
import type { ShopChoice, ShopMenuWords } from "@/modules/types"
import type { personToneOf } from "@/modules/config"
import { PHONE_ONLY_CLASS_NAME, WIDE_ONLY_CLASS_NAME } from "./classNames"

/** The words and places of the bar. */
export interface SiteBarView {
    readonly brand: string
    readonly homeHref: string
    /** The words that say these are not the vendors' pages; nothing closes them. An empty string on a preview. */
    readonly warning: string
    /** The words that say changes do not come in for now; an empty string while they do. */
    readonly lost: string
    /** The page on screen, which a phone's bar names; an empty string for a page that has its own head there. */
    readonly place: string
    /** The shop on screen; absent until the list is read. */
    readonly shop: ShopChoice | undefined
    /** The shops of the menu. */
    readonly shops: ReadonlyArray<ShopChoice>
    readonly shopWords: ShopMenuWords
    /** True when this tab shows one shop only: its name stands alone, with no menu. */
    readonly isOnlyShop: boolean
    /** The bar whose shop menu is open: both bars are in the page and one is hidden, so each opens its own. */
    readonly shopMenuIn: ShopBar | null
    /** A signed-in reader has the shop and the person they play in the bar. */
    readonly isSignedIn: boolean
    readonly isAccountOpen: boolean
    readonly accountMenu: string
    readonly role: string
    readonly name: string
    /** The line under the name in the menu: the email of a person. */
    readonly detail: string
    /** The colours of the person's picture, theirs everywhere. */
    readonly tone: ReturnType<typeof personToneOf>
    /** The address of their picture; null while letters stand for it. */
    readonly picture: string | null
    readonly account: AccountPanelWords
}

/** What the bar reports. */
export interface SiteBarActions {
    readonly setAccountOpen: (isOpen: boolean) => void
    readonly setShopMenuIn: (bar: ShopBar | null) => void
    readonly chooseShop: (id: string) => void
    readonly shopCommand: (id: string) => void
    readonly changeLanguage: (locale: string) => void
    readonly signOut: () => void
    /** The picture was pressed, on a phone. */
    readonly openMore: () => void
}

/** The two bars of the page: the wide one over the side bar, the narrow one of a phone. */
export type ShopBar = "wide" | "narrow"

/** Props for {@link SiteBarBase}. */
export type SiteBarBaseProps = {
    readonly props: SiteBarView
    readonly on: SiteBarActions
}

const personMenu = ({ props, on }: SiteBarBaseProps): ReactElement => (
    <Popover
        label={props.accountMenu}
        size="sm"
        placement="bottom"
        isOpen={props.isAccountOpen}
        onOpenChange={on.setAccountOpen}
        trigger={
            <PlainPressable size="control">
                <Cluster gap="inline" align="center" wrap={false}>
                    <PersonLine name={props.name} caption={props.role} tone={props.tone} picture={props.picture} />
                    <Icon name="menu" />
                </Cluster>
            </PlainPressable>
        }
    >
        <AccountPanel
            words={props.account}
            person={<PersonLine name={props.name} caption={props.detail} tone={props.tone} picture={props.picture} />}
            onLeave={() => on.setAccountOpen(false)}
            onLanguage={on.changeLanguage}
            onSignOut={on.signOut}
        />
    </Popover>
)

/** The shop on screen: its name alone in the one-shop mode, else the switch. */
const shopOf = ({ props, on }: SiteBarBaseProps, isPictureOnly: boolean): ReactElement | null => {
    if (props.shop === undefined) return null
    const bar: ShopBar = isPictureOnly ? "narrow" : "wide"
    const line = <ShopLine name={props.shop.name} picture={props.shop.picture} isPictureOnly={isPictureOnly} />
    if (props.isOnlyShop) return line
    return (
        <ShopMenu
            words={props.shopWords}
            shops={props.shops}
            current={props.shop}
            line={line}
            isPictureOnly={isPictureOnly}
            isOpen={props.shopMenuIn === bar}
            onOpen={(isOpen) => on.setShopMenuIn(isOpen ? bar : null)}
            onChoose={on.chooseShop}
            onCommand={on.shopCommand}
        />
    )
}

/** The bar over the side bar: the tool's name, the warning, the shop and the person. */
const WideBar = ({ props, on }: SiteBarBaseProps): ReactElement => (
    <TopBar
        startInset="sidebar"
        brand={<SiteBrand name={props.brand} href={props.homeHref} />}
        actions={
            <Cluster gap="section" align="center" wrap={false}>
                {props.lost === "" ? null : <Badge tone="danger">{props.lost}</Badge>}
                {props.warning === "" ? null : <Badge tone="warning">{props.warning}</Badge>}
                {props.isSignedIn ? shopOf({ props, on }, false) : null}
                {props.isSignedIn ? personMenu({ props, on }) : null}
            </Cluster>
        }
    />
)

/** The one line under the page's name on a phone: a broken connection is said first. */
const bannerOf = ({ lost, warning }: SiteBarView): string => (lost === "" ? warning : lost)

/** The picture of the one who is played, where they have one. */
const pictureOf = ({ picture }: SiteBarView) => (picture === null ? {} : { src: picture })

/** The bar of a phone: the page's name over the warning, and the two pictures. */
const PhoneBar = ({ props, on }: SiteBarBaseProps): ReactElement => (
    <TopBar
        brand={
            <Stack gap="identity" align="start">
                {props.place === "" ? (
                    <Text role="title.section">{props.brand}</Text>
                ) : (
                    <Heading level={1}>{props.place}</Heading>
                )}
                {bannerOf(props) === "" ? null : (
                    <Text role="caption" tone={props.lost === "" ? "muted" : "danger"}>
                        {bannerOf(props)}
                    </Text>
                )}
            </Stack>
        }
        actions={
            props.isSignedIn ? (
                <Cluster gap="inline" align="center" wrap={false}>
                    {shopOf({ props, on }, true)}
                    <Avatar name={props.name} tone={props.tone} {...pictureOf(props)} onPress={on.openMore} />
                </Cluster>
            ) : null
        }
    />
)

const SiteBarFace = (props: SiteBarBaseProps): ReactElement => (
    <>
        <div className={PHONE_ONLY_CLASS_NAME}>
            <PhoneBar {...props} />
        </div>
        <div className={WIDE_ONLY_CLASS_NAME}>
            <WideBar {...props} />
        </div>
    </>
)

/** The bar of the tool: its name, the words that say these are not the vendors' pages, the shop on screen and the person being played. */
export const SiteBarBase = (props: SiteBarBaseProps): ReactElement => <SiteBarFace {...props} />
